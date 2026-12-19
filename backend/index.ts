import { createServer } from "http";
import { WebSocketServer, WebSocket } from "ws";
import Groq from "groq-sdk";
import "dotenv/config";
import dns from "node:dns";
import net from "node:net";
import { createHmac, timingSafeEqual } from "node:crypto";
import { getLevel } from "./levels/index.ts";
import type { LevelConfig } from "./levels/index.ts";
import { SpeechLog } from "./levels/evidence.ts";
import type { WhisperMeta } from "./levels/evidence.ts";
import { buildScores } from "./levels/report.ts";
import type { Scores } from "./levels/report.ts";

// WSL network fix: prefer IPv4 and give each connection attempt more time
dns.setDefaultResultOrder("ipv4first");
(net as unknown as { setDefaultAutoSelectFamilyAttemptTimeout?: (ms: number) => void })
  .setDefaultAutoSelectFamilyAttemptTimeout?.(5000);

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY!, maxRetries: 4, timeout: 30000 });

// ---------- security and limits (set values in backend/.env) ----------
const WS_SECRET = process.env.WS_SECRET || "";
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGIN || "http://localhost:3000").split(",").map((o) => o.trim());
const TRUST_PROXY = process.env.TRUST_PROXY === "1"; // set to 1 when behind nginx/Caddy/Fly
const MAX_SESSION_MS = 25 * 60 * 1000; // hard cap per connection
const MAX_AUDIO_BYTES = 2 * 1024 * 1024; // max size of one audio message
const MAX_CONNECTIONS_PER_IP = 3;
const MAX_EXAMS_PER_IP_PER_DAY = Number(process.env.MAX_EXAMS_PER_IP_PER_DAY || 5);

// With WS_SECRET set: token check, origin check and limits are on (production).
// Without it: TEST mode, none of these apply.
const SECURE = WS_SECRET.length > 0;
if (!SECURE) console.warn("WS_SECRET not set: running in TEST mode (no token check, no limits).");

function verifyToken(token: string): boolean {
  const [exp, sig] = token.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const expected = createHmac("sha256", WS_SECRET).update(exp).digest("hex");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

const connectionsPerIp = new Map<string, number>();
const examsPerIp = new Map<string, { day: string; count: number }>();

function examAllowed(ip: string): boolean {
  const day = new Date().toISOString().slice(0, 10);
  const e = examsPerIp.get(ip);
  if (!e || e.day !== day) {
    examsPerIp.set(ip, { day, count: 1 });
    return true;
  }
  if (e.count >= MAX_EXAMS_PER_IP_PER_DAY) return false;
  e.count += 1;
  return true;
}

function clientIp(req: { headers: Record<string, string | string[] | undefined>; socket: { remoteAddress?: string } }): string {
  if (TRUST_PROXY) {
    const xf = req.headers["x-forwarded-for"];
    const first = (Array.isArray(xf) ? xf[0] : xf)?.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.socket.remoteAddress || "unknown";
}

function errText(err: unknown): string {
  const e = err as { message?: string; cause?: { code?: string } };
  return (e?.message || String(err)).slice(0, 120) + (e?.cause?.code ? " (" + e.cause.code + ")" : "");
}

async function withRetry<T>(label: string, fn: () => Promise<T>, tries = 4): Promise<T> {
  let lastErr: unknown;
  for (let i = 1; i <= tries; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      console.warn(`${label} failed, try ${i}/${tries}: ${errText(err)}`);
      if (i < tries) await new Promise((r) => setTimeout(r, 600 * i));
    }
  }
  throw lastErr;
}

const EXAM_LANG = process.env.EXAM_LANG === "en" ? "en" : "de";
const LANG_NAME = EXAM_LANG === "en" ? "English" : "German";

// change the voices in backend/.env (VOICE_EXAMINER_ID, VOICE_PARTNER_ID), no code edit needed
const VOICES: Record<string, string> = {
  invigilator: process.env.VOICE_EXAMINER_ID || "225ba8cf-9fc2-4371-a78c-fe38ba38898a",
  partner: process.env.VOICE_PARTNER_ID || "d6b0c62a-c7ff-477c-9a1f-eadd64b94360",
};

// ---------- live turn-taking settings (change the numbers here; levels can override some of them) ----------
const TURN_WAIT_MS = 900; // wait after a transcript before the AI answers (student may continue)
const TURN_FILLER_MS = 2500; // wait longer when the student stopped on "und", "also", "weil"...
const CLOSING_RE =
  /(das war (meine|unsere) pr[äa]sentation|das war['’]?s|das wars|vielen dank f[üu]r (ihre|eure|deine) aufmerksamkeit|ich bin (jetzt |damit )?fertig|damit bin ich fertig|ende meiner pr[äa]sentation|danke f[üu]r die diskussion)[\s.!,]*$/i;
const FILLER_END_RE = /(?:^|\s)(und|also|weil|aber|oder|dass|denn|dann|sondern|damit|obwohl|äh|ähm|ehm)[\s.,…-]*$/i;

function endsWithClosing(text: string): boolean {
  return CLOSING_RE.test(text.trim().slice(-90));
}

type WhisperResult = {
  duration?: number;
  segments?: { no_speech_prob?: number; avg_logprob?: number; compression_ratio?: number }[];
};

// Whisper invents text from silence, breathing and background noise.
// Returns true when the transcript looks like that and should be ignored.
function isJunkTranscript(text: string, r: WhisperResult): boolean {
  const segs = r.segments || [];
  const cleaned = text.toLowerCase().replace(/[^\p{L}\s]/gu, "").trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;

  // most segments are probably not speech, or Whisper is unsure of what it heard
  if (segs.length > 0 && segs.every((sg) => (sg.no_speech_prob ?? 0) > 0.5)) return true;
  if (segs.length > 0 && segs.every((sg) => (sg.avg_logprob ?? 0) < -1.2)) return true;
  // repetition loops such as "die die die die die"
  if (segs.some((sg) => (sg.compression_ratio ?? 0) > 2.4)) return true;
  if (words.length >= 4 && new Set(words).size <= Math.ceil(words.length / 4)) return true;
  // sounds like "sssss" or "mmmm"
  if (words.length === 1 && /^(\p{L})\1{2,}$/u.test(words[0]!)) return true;

  // typical phrases Whisper adds to silence, only when the clip was very short
  const HALLUCINATIONS = [
    "you", "thank you", "thanks", "bye", "thanks for watching", "thank you for watching",
    "vielen dank", "danke", "vielen dank fürs zuschauen", "tschüss", "bis zum nächsten mal",
    "untertitel der amara org community", "untertitel im auftrag des zdf", "untertitelung des zdf",
  ];
  if (HALLUCINATIONS.includes(cleaned) && (r.duration ?? 0) < 3) return true;

  return false;
}

type Message = { role: string; content: string };
const sessions = new Map<string, Message[]>();

const server = createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("ok");
    return;
  }
  res.writeHead(404);
  res.end();
});

const wss = new WebSocketServer({
  server,
  path: "/voice",
  maxPayload: SECURE ? MAX_AUDIO_BYTES : 50 * 1024 * 1024,
  verifyClient: (info, cb) => {
    if (!SECURE) return cb(true);
    const origin = info.origin || "";
    if (!ALLOWED_ORIGINS.includes(origin)) return cb(false, 403, "Origin not allowed");

    const token = new URL(info.req.url || "", "http://x").searchParams.get("token") || "";
    if (!verifyToken(token)) return cb(false, 401, "Invalid or expired token");

    const ip = clientIp(info.req);
    if ((connectionsPerIp.get(ip) || 0) >= MAX_CONNECTIONS_PER_IP) return cb(false, 429, "Too many connections");
    cb(true);
  },
});

wss.on("connection", (ws: WebSocket, req) => {
  const ip = clientIp(req);
  connectionsPerIp.set(ip, (connectionsPerIp.get(ip) || 0) + 1);
  const sessionKiller = SECURE ? setTimeout(() => ws.close(4000, "Session time limit"), MAX_SESSION_MS) : undefined;
  console.log("Client connected:", ip);

  let level: LevelConfig = getLevel(undefined); // the page chooses A1, A2, B1 or B2 in its "start" message (B2 is the default)
  let currentStage = level.firstStage;
  // exam content of this level: topics for B2, cards for A1, A2 and B1 (the page sends them)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let ctx: any = level.initContext({}).ctx;
  let currentLang: "de" | "en" = "de";
  const sessionId = "session_" + Date.now();
  sessions.set(sessionId, []);
  // everything the student really said (and what the examiner asked), kept for the whole exam for the final report.
  // The chat history below is cut to 40 messages, this log is not.
  let log = new SpeechLog();

  // ---------- live turn-taking state (per connection) ----------
  let userSpeaking = false; // the page says the student is speaking right now
  let inflight = 0; // AI turns being generated or sent
  let pending: string[] = []; // student sentences not answered yet
  let liveTimer: ReturnType<typeof setTimeout> | undefined;
  let presWords = 0;
  let studentTurns = 0;
  let closingSaid = false;
  let autoNextSent = false;
  let roundDoneSent = false; // one round inside a part is finished, waiting for the page to start the next one

  function clearLive() {
    if (liveTimer) clearTimeout(liveTimer);
    liveTimer = undefined;
  }

  function resetStageState() {
    clearLive();
    pending = [];
    presWords = 0;
    studentTurns = 0;
    closingSaid = false;
    userSpeaking = false;
    autoNextSent = false;
    roundDoneSent = false;
  }

  // tells the page to move on; the page then sends stage_change as usual
  function autoNext(afterAudio: boolean) {
    const nxt = level.next[currentStage];
    if (!nxt || autoNextSent) return;
    autoNextSent = true;
    console.log("Auto next:", currentStage, "->", nxt);
    ws.send(JSON.stringify({ type: "auto_next", from: currentStage, to: nxt, afterAudio }));
  }

  // tells the page that one round of this part is finished (A1 cards); the page then starts the next round
  function roundDone(afterAudio: boolean) {
    if (roundDoneSent) return;
    roundDoneSent = true;
    console.log("Round done:", currentStage, "round", ctx?.round);
    ws.send(JSON.stringify({ type: "round_done", stage: currentStage, round: ctx?.round ?? 0, afterAudio }));
  }

  // decides what happens after the student stopped talking
  function armLive() {
    clearLive();
    if (userSpeaking || inflight > 0 || autoNextSent || roundDoneSent) return;
    if (level.silentStages.has(currentStage)) {
      if (closingSaid) liveTimer = setTimeout(() => autoNext(false), 700);
      else if (presWords >= (level.presMinWords ?? 40)) liveTimer = setTimeout(() => autoNext(false), level.presIdleMs ?? 8000);
      return;
    }
    if (level.turnStages.has(currentStage) && pending.length > 0) {
      const joined = pending.join(" ");
      const base = level.turnWaitMs?.(currentStage, ctx, studentTurns) ?? TURN_WAIT_MS;
      const wait = closingSaid ? 300 : FILLER_END_RE.test(joined) ? Math.max(TURN_FILLER_MS, base) : base;
      liveTimer = setTimeout(() => void answerPending(), wait);
    }
  }

  async function answerPending(): Promise<void> {
    liveTimer = undefined;
    if (inflight > 0 || pending.length === 0 || userSpeaking) return;
    const text = pending.join(" ").trim();
    pending = [];
    const stage = currentStage;
    const closing = closingSaid;
    closingSaid = false;
    studentTurns += 1;

    // the student ends the part by saying a closing phrase (B2 debate, A2 and B1 planning)
    if (closing && level.closingEndsStage?.(stage, studentTurns)) {
      const h = sessions.get(sessionId) || [];
      h.push({ role: "user", content: text });
      sessions.set(sessionId, h);
      autoNext(false);
      return;
    }

    const r = await generateAndSpeak(text, stage);
    if (currentStage !== stage) return; // stage changed while the AI was answering

    // the level decides: go on, finish a round, or finish the whole part
    const verdict = level.afterTurn(stage, ctx, { text, turns: studentTurns, consensus: r.consensus });
    if (verdict === "stage") autoNext(r.audioSent);
    else if (verdict === "round") roundDone(r.audioSent);
    else armLive(); // the student may have spoken while the AI answered
  }

  async function generateAndSpeak(userText: string | null, stage: string): Promise<{ audioSent: boolean; consensus: boolean }> {
    inflight += 1;
    try {
      return await generateAndSpeakInner(userText, stage);
    } finally {
      inflight -= 1;
    }
  }

  async function generateAndSpeakInner(userText: string | null, stage: string): Promise<{ audioSent: boolean; consensus: boolean }> {
    let consensus = false;
    try {
      ws.send(JSON.stringify({ type: "processing" }));

      const history = sessions.get(sessionId) || [];
      if (userText !== null) history.push({ role: "user", content: userText });
      if (history.length > 40) history.splice(0, history.length - 40);
      sessions.set(sessionId, history);

      console.log("LLM stage:", stage, userText !== null ? "user: " + userText.slice(0, 50) : "(stage trigger)");

      const isResult = stage === "RESULT";
      const trigger = userText === null ? "\n\nINSTRUCTION: " + level.trigger(stage, ctx) : "";
      const speakerRole = level.speaker(stage, ctx, userText === null ? "trigger" : "turn", studentTurns);

      let rawText = "";
      let scores: Scores | null = null;
      let aiText = "";

      if (isResult) {
        // the result is built from the full speech log (not from the cut chat history): measured facts,
        // real quotes and hard limits on the points, see levels/report.ts
        scores = await buildScores(groq, level, log);
        aiText = scores ? scores.feedback : "I could not generate your scores. Please try again.";
      } else {
        const response = await groq.chat.completions.create({
          model: "openai/gpt-oss-120b",
          reasoning_effort: "low",
          messages: [
            { role: "system" as const, content: level.systemPrompt(stage, ctx, studentTurns) + "\n\nREPLY LANGUAGE: " + (currentLang === "en" ? "English" : "German") + " only." + trigger },
            ...history.map((m) => ({
              role: (m.role === "user" ? "user" : "assistant") as "user" | "assistant",
              content: m.content || "",
            })),
          ],
          max_tokens: level.maxTokens?.(stage) ?? 400,
          temperature: 0.7,
        });
        rawText = response.choices[0]?.message?.content || "";
        consensus = /\[\[\s*CONSENSUS\s*\]\]/i.test(rawText);
        aiText = rawText.replace(/\[\[\s*CONSENSUS\s*\]\]/gi, "").replace(/[*#_`]/g, "").trim();
        log.addAi(stage, speakerRole, aiText);
      }

      history.push({ role: "assistant", content: aiText });
      sessions.set(sessionId, history);

      console.log("LLM:", aiText.slice(0, 80));
      ws.send(JSON.stringify({ type: "transcript_ai", text: aiText, speaker: speakerRole }));
      if (scores) ws.send(JSON.stringify({ type: "result_scores", data: scores }));

      const voiceId = speakerRole === "partner"
        ? VOICES["partner"]
        : VOICES["invigilator"];

      // Use Cartesia HTTP API — reliable, no WebSocket issues
      const ttsRes = await withRetry("Cartesia", async () => {
        const r = await fetch("https://api.cartesia.ai/tts/bytes", {
          method: "POST",
          headers: {
            "X-API-Key": process.env.CARTESIA_API_KEY!,
            "Cartesia-Version": "2024-11-13",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model_id: "sonic-3",
            transcript: aiText,
            language: stage === "RESULT" ? "en" : currentLang,
            voice: { mode: "id", id: voiceId },
            output_format: {
              container: "mp3",
              bit_rate: 128000,
              sample_rate: 44100,
            },
          }),
          signal: AbortSignal.timeout(25000),
        });
        if (r.status >= 500 || r.status === 429) throw new Error("Cartesia status " + r.status);
        return r;
      });

      if (!ttsRes.ok) {
        const err = await ttsRes.text();
        console.error("Cartesia error:", err);
        ws.send(JSON.stringify({ type: "error", message: err }));
        return { audioSent: false, consensus };
      }

      const audioBuffer = await ttsRes.arrayBuffer();
      const audioBase64 = Buffer.from(audioBuffer).toString("base64");
      console.log("Cartesia TTS done, size:", audioBuffer.byteLength);

      ws.send(JSON.stringify({ type: "audio_mp3", data: audioBase64, speaker: speakerRole }));
      ws.send(JSON.stringify({ type: "turn_complete" }));
      return { audioSent: true, consensus };

    } catch (err) {
      console.error("generateAndSpeak error:", errText(err));
      // drop the unanswered student message so the next turn starts clean
      if (userText !== null) {
        const h = sessions.get(sessionId);
        const last = h && h[h.length - 1];
        if (h && last && last.role === "user" && last.content === userText) h.pop();
      }
      ws.send(JSON.stringify({ type: "error", message: "Network problem. Please speak again." }));
      ws.send(JSON.stringify({ type: "turn_complete" }));
      return { audioSent: false, consensus: false };
    }
  }

  ws.on("message", async (data: Buffer) => {
    try {
      const text = data.toString("utf8");

      if (text.startsWith("{")) {
        const msg = JSON.parse(text) as Record<string, string>;

        if (msg["type"] === "start") {
          // the page says which level it is (A1, A2, B1 or B2); without it the old B2 flow is used
          level = getLevel(msg["level"]);
          const wanted = msg["stage"] || level.firstStage;
          if (!level.stages.includes(wanted)) return;
          if (SECURE && wanted === level.firstStage && !examAllowed(ip)) {
            ws.send(JSON.stringify({ type: "error", message: "Daily exam limit reached. Please try again tomorrow." }));
            ws.close(4001, "Daily limit");
            return;
          }
          // exam content for this level: new topics for B2 (the page sends the ones it already had and the
          // current ones when it reconnects), cards sent by the page for A1, A2 and B1
          const init = level.initContext(msg as unknown as Record<string, unknown>);
          ctx = init.ctx;
          console.log("Level:", level.level, "| stage:", wanted);
          currentStage = wanted;
          resetStageState();
          sessions.set(sessionId, []);
          log = new SpeechLog();
          ws.send(JSON.stringify({ type: "connected", stage: currentStage, level: level.level }));
          if (init.announce) ws.send(JSON.stringify(init.announce));

          await generateAndSpeak(null, currentStage);
        }

        if (msg["type"] === "stage_change") {
          const nextStage = msg["stage"] || "";
          if (!level.stages.includes(nextStage)) return;
          if (SECURE && nextStage !== level.next[currentStage]) {
            console.warn("Rejected stage change:", currentStage, "->", nextStage);
            return;
          }
          currentStage = nextStage;
          // the page can send content changes together with the stage change (for example round 0 and no card drawn yet)
          const patch = (msg as unknown as Record<string, unknown>)["ctx"];
          if (patch && typeof patch === "object") ctx = { ...ctx, ...(patch as object) };
          resetStageState();

          await generateAndSpeak(null, currentStage);
        }

        if (msg["type"] === "context") {
          // the page changed something inside the current part: a card was drawn, the next round starts, a topic was chosen
          const m3 = msg as unknown as Record<string, unknown>;
          if (m3["ctx"] && typeof m3["ctx"] === "object") ctx = { ...ctx, ...(m3["ctx"] as object) };
          if (m3["newRound"] === true) {
            clearLive();
            pending = [];
            presWords = 0;
            studentTurns = 0;
            closingSaid = false;
            roundDoneSent = false;
            autoNextSent = false;
          }
          if (m3["speak"] === true && inflight === 0) await generateAndSpeak(null, currentStage);
        }

        if (msg["type"] === "speaking") {
          // the page tells us when the student starts talking, so the AI never cuts in
          const v = (msg as unknown as Record<string, unknown>)["value"];
          if (v === true) {
            userSpeaking = true;
            clearLive();
          } else {
            userSpeaking = false;
            armLive();
          }
        }

        if (msg["type"] === "interrupt") {
          ws.send(JSON.stringify({ type: "interrupted" }));
          console.log("Interrupted");
        }

      } else {
        userSpeaking = false; // this audio is the end of the student's sentence
        if (data.length < 3000) {
          armLive();
          return;
        }

        // the AI speaks alone in this part, or a round just finished, or the student must draw a card first
        if (level.aiOnlyStages.has(currentStage) || roundDoneSent || level.muted?.(currentStage, ctx)) {
          ws.send(JSON.stringify({ type: "turn_complete" }));
          return;
        }

        console.log("STT: audio size:", data.length);

        const audioFile = new File([new Uint8Array(data)], "audio.webm", { type: "audio/webm" });

        const transcription = (await groq.audio.transcriptions.create({
          file: audioFile,
          model: "whisper-large-v3",
          response_format: "verbose_json",
          language: currentLang,
          temperature: 0,
        })) as unknown as { text: string; language?: string };

        const userText = transcription.text?.trim();
        if (!userText || userText.length < 2) {
          ws.send(JSON.stringify({ type: "turn_complete" }));
          return;
        }

        // ignore background noise that Whisper turns into fake words
        if (isJunkTranscript(userText, transcription as unknown as WhisperResult)) {
          console.log("Ignored noise:", userText);
          ws.send(JSON.stringify({ type: "turn_complete" }));
          return;
        }

        // switch language only when the student clearly asks for it
        const asksEnglish = /(speak|talk|switch|sprich|sprechen|wechsel).*(english|englisch)/i.test(userText);
        const asksGerman = /(speak|talk|switch|sprich|sprechen|wechsel).*(german|deutsch)/i.test(userText);
        if (userText.split(/\s+/).length <= 8) {
          if (asksEnglish) {
            currentLang = "en";
            log.askedForEnglish = true;
          }
          else if (asksGerman) currentLang = "de";
        }

        console.log("STT:", userText);
        ws.send(JSON.stringify({ type: "transcript_user", text: userText }));
        if (currentStage !== "RESULT") log.addStudent(currentStage, userText, transcription as unknown as WhisperMeta);

        if (level.silentStages.has(currentStage)) {
          const hist = sessions.get(sessionId) || [];
          const last = hist[hist.length - 1];
          if (last && last.role === "user") last.content += " " + userText;
          else hist.push({ role: "user", content: userText });
          sessions.set(sessionId, hist);

          // presentation ends by itself: closing phrase, or enough words and then silence
          presWords += userText.split(/\s+/).filter(Boolean).length;
          if (presWords >= 25 && endsWithClosing(userText)) closingSaid = true;
          ws.send(JSON.stringify({ type: "turn_complete" }));
          armLive();
          return;
        }

        if (level.turnStages.has(currentStage)) {
          // collect the sentence; the AI answers when the student has really stopped
          pending.push(userText);
          if (endsWithClosing(userText)) closingSaid = true;
          ws.send(JSON.stringify({ type: "turn_complete" }));
          armLive();
          return;
        }

        await generateAndSpeak(userText, currentStage);
      }

    } catch (err) {
      console.error("WS message error:", errText(err));
      ws.send(JSON.stringify({ type: "error", message: "Network problem. Please speak again." }));
      ws.send(JSON.stringify({ type: "turn_complete" }));
    }
  });

  ws.on("close", () => {
    console.log("Client disconnected");
    clearTimeout(sessionKiller);
    clearLive();
    const n = (connectionsPerIp.get(ip) || 1) - 1;
    if (n <= 0) connectionsPerIp.delete(ip);
    else connectionsPerIp.set(ip, n);
    sessions.delete(sessionId);
  });
});

server.listen(8787, () => {
  console.log("Backend running on http://localhost:8787");
  console.log("Voice WebSocket on ws://localhost:8787/voice");
  console.log("Examiner voice:", VOICES["invigilator"], "| Partner voice:", VOICES["partner"]);
});
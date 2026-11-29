import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

interface LanguageToolMatch {
  message: string;
  offset: number;
  length: number;
  replacements: { value: string }[];
  rule?: { issueType?: string; category?: { name?: string } };
}

interface LanguageToolResponse {
  matches?: LanguageToolMatch[];
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { text?: unknown };
    const text = typeof body.text === "string" ? body.text.trim() : "";

    if (!text) {
      return NextResponse.json({ error: "Please enter some German text." }, { status: 400 });
    }
    if (text.length > 12000) {
      return NextResponse.json({ error: "Please keep your writing under 12,000 characters." }, { status: 400 });
    }

    // Point this to a LanguageTool server running on your own computer or server.
    // No Cartesia, hosted LLM, or paid grammar API is called by this route.
    const languageToolUrl = process.env.LANGUAGETOOL_URL || "http://localhost:8010/v2/check";
    const form = new URLSearchParams({
      text,
      language: "de-DE",
      enabledOnly: "false",
    });

    const response = await fetch(languageToolUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
      signal: AbortSignal.timeout(20000),
      cache: "no-store",
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: `LanguageTool returned an error (${response.status}). Check that your local LanguageTool server is running.` },
        { status: 502 },
      );
    }

    const result = (await response.json()) as LanguageToolResponse;
    const matches = Array.isArray(result.matches) ? result.matches : [];

    // Apply each first suggestion from right to left so earlier offsets remain valid.
    // Ignore overlapping matches to avoid accidentally corrupting the corrected text.
    const sortedForCorrection = [...matches]
      .filter((match) => Number.isInteger(match.offset) && match.offset >= 0 && match.length >= 0)
      .sort((a, b) => b.offset - a.offset || b.length - a.length);

    let correctedText = text;
    let lastAppliedOffset = Number.POSITIVE_INFINITY;
    for (const match of sortedForCorrection) {
      const end = match.offset + match.length;
      if (end > lastAppliedOffset) continue;
      const replacement = match.replacements?.[0]?.value;
      if (typeof replacement !== "string") continue;
      correctedText = `${correctedText.slice(0, match.offset)}${replacement}${correctedText.slice(end)}`;
      lastAppliedOffset = match.offset;
    }

    return NextResponse.json({ matches, correctedText });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    const isTimeout = message.toLowerCase().includes("timeout");
    return NextResponse.json(
      {
        error: isTimeout
          ? "The writing checker took too long to respond. Please try again."
          : "Could not connect to LanguageTool. Start your local LanguageTool server and check LANGUAGETOOL_URL.",
      },
      { status: 503 },
    );
  }
}

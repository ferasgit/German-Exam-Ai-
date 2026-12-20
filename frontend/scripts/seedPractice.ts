import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { upsertPracticeQuestions } from "../src/lib/seedPractice";

function loadEnvLocal() {
  if (process.env.MONGODB_URI) return;
  const candidates = [
    path.resolve(process.cwd(), ".env.local"),
    path.resolve(process.cwd(), "frontend/.env.local"),
  ];
  for (const envPath of candidates) {
    if (!fs.existsSync(envPath)) continue;
    const raw = fs.readFileSync(envPath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
    if (process.env.MONGODB_URI) break;
  }
}

async function main() {
  loadEnvLocal();

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not set in environment or .env.local");
  }

  await mongoose.connect(uri, { bufferCommands: false });
  const summary = await upsertPracticeQuestions();
  console.log("Practice questions seeded successfully:", summary);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("Failed to seed practice questions:", err);
  process.exit(1);
});

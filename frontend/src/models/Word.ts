import { Schema, models, model } from "mongoose";

const WordSchema = new Schema(
  {
    word: { type: String, required: true, unique: true, trim: true },
    article: { type: String, enum: ["der", "die", "das", null], default: null },
    plural: { type: String, default: null },
    partOfSpeech: { type: String, required: true }, // noun, verb, adjective, etc.
    english: { type: String, required: true },
    level: { type: String, enum: ["A1", "A2", "B1", "B2", "C1"], required: true },
    category: { type: String, default: "General" }, // Daily Life, Work, Nursing, Exam
    exampleDe: { type: String, required: true },
    exampleEn: { type: String, required: true },
    source: {
      type: String,
      enum: ["seed", "curated", "ai-generated"],
      default: "ai-generated",
    },
  },
  { timestamps: true }
);

// Index for fast case-insensitive search on German & English words
WordSchema.index({ word: 1, english: 1 });

export const Word = models.Word || model("Word", WordSchema);
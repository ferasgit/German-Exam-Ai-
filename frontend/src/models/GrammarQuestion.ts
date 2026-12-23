import mongoose, { Schema, Document, Model } from "mongoose";

export type GrammarDifficulty = "easy" | "medium" | "hard";
export type GrammarLevel = "A1" | "A2" | "B1" | "B2";

export interface IGrammarQuestion extends Document {
  sentence: string;
  options: string[];
  correctAnswer: string;
  translation: string;
  topic: string;
  difficulty: GrammarDifficulty;
  level: GrammarLevel;
  explanation: string;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const GrammarQuestionSchema = new Schema<IGrammarQuestion>(
  {
    sentence: { type: String, required: true, trim: true },
    options: {
      type: [String],
      required: true,
      validate: {
        validator: (arr: string[]) => Array.isArray(arr) && arr.length === 4,
        message: "GrammarQuestion must have exactly 4 options.",
      },
    },
    correctAnswer: { type: String, required: true, trim: true },
    translation: { type: String, required: true, trim: true },
    topic: { type: String, required: true, trim: true, index: true },
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      required: true,
    },
    level: {
      type: String,
      enum: ["A1", "A2", "B1", "B2"],
      required: true,
      index: true,
    },
    explanation: { type: String, required: true, trim: true },
    order: { type: Number, required: true, default: 1, index: true },
  },
  { timestamps: true }
);

const GrammarQuestion: Model<IGrammarQuestion> =
  mongoose.models.GrammarQuestion ||
  mongoose.model<IGrammarQuestion>("GrammarQuestion", GrammarQuestionSchema);

export default GrammarQuestion;

import mongoose, { Schema, Document, Model, Types } from "mongoose";
import type {
  CefrLevel,
  ExamBoard,
  PracticeSkill,
  PracticeTeil,
} from "./PracticeQuestion";

export interface IPracticeAttempt extends Document {
  studentId: Types.ObjectId;
  questionId: Types.ObjectId;
  examBoard: ExamBoard;
  level: CefrLevel;
  skill: PracticeSkill;
  teil: PracticeTeil;
  userAnswer: unknown;
  correctAnswer?: unknown;
  isCorrect: boolean;
  score: number;
  mistakes?: string[];
  feedback?: string;
  xpEarned: number;
  isRetry: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PracticeAttemptSchema = new Schema<IPracticeAttempt>(
  {
    studentId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    questionId: {
      type: Schema.Types.ObjectId,
      ref: "PracticeQuestion",
      required: true,
      index: true,
    },
    examBoard: {
      type: String,
      enum: ["telc", "goethe"],
      required: true,
    },
    level: {
      type: String,
      enum: ["A1", "A2", "B1", "B2"],
      required: true,
    },
    skill: {
      type: String,
      enum: ["hoeren", "lesen", "schreiben", "sprechen"],
      required: true,
    },
    teil: {
      type: Number,
      enum: [1, 2, 3],
      required: true,
    },
    userAnswer: { type: Schema.Types.Mixed, required: true },
    correctAnswer: { type: Schema.Types.Mixed, default: undefined },
    isCorrect: { type: Boolean, required: true, default: false },
    score: { type: Number, required: true, default: 0, min: 0, max: 100 },
    mistakes: { type: [String], default: undefined },
    feedback: { type: String, default: undefined },
    xpEarned: { type: Number, required: true, default: 0 },
    isRetry: { type: Boolean, required: true, default: false },
  },
  { timestamps: true }
);

PracticeAttemptSchema.index({
  studentId: 1,
  examBoard: 1,
  level: 1,
  skill: 1,
  teil: 1,
  createdAt: -1,
});

const PracticeAttempt: Model<IPracticeAttempt> =
  mongoose.models.PracticeAttempt ||
  mongoose.model<IPracticeAttempt>("PracticeAttempt", PracticeAttemptSchema);

export default PracticeAttempt;

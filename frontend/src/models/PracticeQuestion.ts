import mongoose, { Schema, Document, Model } from "mongoose";

export type ExamBoard = "telc" | "goethe";
export type CefrLevel = "A1" | "A2" | "B1" | "B2";
export type PracticeSkill = "hoeren" | "lesen" | "schreiben" | "sprechen";
export type PracticeTeil = 1 | 2 | 3;

export interface IPracticeFormField {
  label: string;
  key: string;
  expected: string;
}

export interface IPracticeQuestion extends Document {
  examBoard: ExamBoard;
  level: CefrLevel;
  skill: PracticeSkill;
  teil: PracticeTeil;
  questionType: string;
  maxAudioPlays?: number;
  title: string;
  instruction: string;
  passage?: string;
  audioText?: string;
  audioUrl?: string;
  formFields?: IPracticeFormField[];
  options?: string[];
  correctAnswer?: string | boolean;
  checklistPoints?: string[];
  explanation: string;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const PracticeFormFieldSchema = new Schema<IPracticeFormField>(
  {
    label: { type: String, required: true, trim: true },
    key: { type: String, required: true, trim: true },
    expected: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const PracticeQuestionSchema = new Schema<IPracticeQuestion>(
  {
    examBoard: {
      type: String,
      enum: ["telc", "goethe"],
      required: true,
      index: true,
    },
    level: {
      type: String,
      enum: ["A1", "A2", "B1", "B2"],
      required: true,
      index: true,
    },
    skill: {
      type: String,
      enum: ["hoeren", "lesen", "schreiben", "sprechen"],
      required: true,
      index: true,
    },
    teil: {
      type: Number,
      enum: [1, 2, 3],
      required: true,
      index: true,
    },
    questionType: { type: String, required: true, trim: true },
    maxAudioPlays: { type: Number, default: undefined },
    title: { type: String, required: true, trim: true },
    instruction: { type: String, required: true, trim: true },
    passage: { type: String, default: undefined },
    audioText: { type: String, default: undefined },
    audioUrl: { type: String, default: undefined },
    formFields: { type: [PracticeFormFieldSchema], default: undefined },
    options: { type: [String], default: undefined },
    correctAnswer: { type: Schema.Types.Mixed, default: undefined },
    checklistPoints: { type: [String], default: undefined },
    explanation: { type: String, required: true, trim: true },
    order: { type: Number, required: true, default: 1 },
  },
  { timestamps: true }
);

PracticeQuestionSchema.index(
  { examBoard: 1, level: 1, skill: 1, teil: 1, order: 1 },
  { unique: true }
);

const PracticeQuestion: Model<IPracticeQuestion> =
  mongoose.models.PracticeQuestion ||
  mongoose.model<IPracticeQuestion>("PracticeQuestion", PracticeQuestionSchema);

export default PracticeQuestion;

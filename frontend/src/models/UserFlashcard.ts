import mongoose, { Schema, Document, Model, Types } from "mongoose";

export type FlashcardSource = "grammar_sprint" | "pair_match" | "dictionary";

export interface IUserFlashcard extends Document {
  studentId: Types.ObjectId;
  source: FlashcardSource;
  sourceRefId: string;
  front: string;
  back: string;
  topic?: string;
  level?: string;
  exampleDe?: string;
  exampleEn?: string;
  mistakeCount: number;
  mastered: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserFlashcardSchema = new Schema<IUserFlashcard>(
  {
    studentId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    source: {
      type: String,
      enum: ["grammar_sprint", "pair_match", "dictionary"],
      required: true,
    },
    sourceRefId: { type: String, required: true, trim: true },
    front: { type: String, required: true, trim: true },
    back: { type: String, required: true, trim: true },
    topic: { type: String, trim: true, default: undefined },
    level: { type: String, trim: true, default: undefined },
    exampleDe: { type: String, trim: true, default: undefined },
    exampleEn: { type: String, trim: true, default: undefined },
    mistakeCount: { type: Number, required: true, default: 1, min: 1 },
    mastered: { type: Boolean, required: true, default: false },
  },
  { timestamps: true }
);

UserFlashcardSchema.index(
  { studentId: 1, source: 1, sourceRefId: 1 },
  { unique: true }
);

const UserFlashcard: Model<IUserFlashcard> =
  mongoose.models.UserFlashcard ||
  mongoose.model<IUserFlashcard>("UserFlashcard", UserFlashcardSchema);

export default UserFlashcard;

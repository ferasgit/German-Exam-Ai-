import mongoose, { Schema, Document, Model, Types } from "mongoose";

export type ActivityType = "grammar_sprint" | "pair_match";

export interface IActivityMistake {
  questionId: string;
  sentence: string;
  userAnswer: string;
  correctAnswer: string;
  translation: string;
  topic: string;
}

export interface IActivityAttempt extends Document {
  studentId: Types.ObjectId;
  activityType: ActivityType;
  weekKey: string;
  score: number;
  totalQuestions: number;
  accuracy: number;
  bestStreak: number;
  xpAwarded: number;
  isReplay: boolean;
  mistakes: IActivityMistake[];
  meta?: Record<string, unknown>;
  createdAt: Date;
}

const ActivityMistakeSchema = new Schema<IActivityMistake>(
  {
    questionId: { type: String, required: true },
    sentence: { type: String, required: true },
    userAnswer: { type: String, required: true },
    correctAnswer: { type: String, required: true },
    translation: { type: String, required: true },
    topic: { type: String, required: true },
  },
  { _id: false }
);

const ActivityAttemptSchema = new Schema<IActivityAttempt>(
  {
    studentId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    activityType: {
      type: String,
      enum: ["grammar_sprint", "pair_match"],
      required: true,
    },
    weekKey: {
      type: String,
      required: true,
      index: true,
    },
    score: { type: Number, required: true, default: 0 },
    totalQuestions: { type: Number, required: true, default: 0 },
    accuracy: { type: Number, required: true, default: 0, min: 0, max: 100 },
    bestStreak: { type: Number, required: true, default: 0 },
    xpAwarded: { type: Number, required: true, default: 0 },
    isReplay: { type: Boolean, required: true, default: false },
    mistakes: { type: [ActivityMistakeSchema], default: [] },
    meta: { type: Schema.Types.Mixed, default: undefined },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

ActivityAttemptSchema.index({
  studentId: 1,
  activityType: 1,
  weekKey: 1,
  createdAt: -1,
});

const ActivityAttempt: Model<IActivityAttempt> =
  mongoose.models.ActivityAttempt ||
  mongoose.model<IActivityAttempt>("ActivityAttempt", ActivityAttemptSchema);

export default ActivityAttempt;

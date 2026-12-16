import mongoose, { Schema, Document, Model } from "mongoose";

export type ActivityType =
  | "flashcard"
  | "dictionary"
  | "minigame"
  | "speaking_sim";

export interface IUserActivity extends Document {
  userId: mongoose.Types.ObjectId;
  instituteId?: mongoose.Types.ObjectId | null;
  type: ActivityType;
  title: string;
  score: number;
  maxScore: number;
  xpEarned: number;
  durationSeconds: number;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

const UserActivitySchema = new Schema<IUserActivity>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    instituteId: {
      type: Schema.Types.ObjectId,
      ref: "Institute",
      default: null,
      index: true,
    },
    type: {
      type: String,
      enum: ["flashcard", "dictionary", "minigame", "speaking_sim"],
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    score: {
      type: Number,
      default: 0,
    },
    maxScore: {
      type: Number,
      default: 100,
    },
    xpEarned: {
      type: Number,
      default: 10,
    },
    durationSeconds: {
      type: Number,
      default: 0,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

const UserActivity: Model<IUserActivity> =
  mongoose.models.UserActivity ||
  mongoose.model<IUserActivity>("UserActivity", UserActivitySchema);

export default UserActivity;
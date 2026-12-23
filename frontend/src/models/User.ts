import mongoose, { Schema, Document, Model, Types } from "mongoose";

export type UserRole = "admin" | "director" | "examiner" | "student";

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  instituteId?: Types.ObjectId | null;
  batchId?: Types.ObjectId | null;
  status: "active" | "pending" | "suspended";
  targetLevel: "A1" | "A2" | "B1" | "B2" | "C1";
  xp: number;
  streak: number;
  lastActiveAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ["admin", "director", "examiner", "student"],
      required: true,
      index: true,
    },
    instituteId: {
      type: Schema.Types.ObjectId,
      ref: "Institute",
      default: null,
      index: true,
    },
    batchId: {
      type: Schema.Types.ObjectId,
      ref: "Batch",
      default: null,
      index: true,
    },
    status: {
      type: String,
      enum: ["active", "pending", "suspended"],
      default: "active",
    },
    targetLevel: {
      type: String,
      enum: ["A1", "A2", "B1", "B2", "C1"],
      default: "B1",
    },
    xp: { type: Number, default: 0 },
    streak: { type: Number, default: 0 },
    lastActiveAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);

export default User;
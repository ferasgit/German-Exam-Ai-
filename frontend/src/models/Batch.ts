import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IBatch extends Document {
  name: string;
  instituteId: Types.ObjectId;
  examinerId: Types.ObjectId;
  inviteCode: string;
  maxSeats: number;
  isLocked: boolean;
  requireApproval: boolean;
  createdAt: Date;
  updatedAt: Date;
  level?: string;
  maxCapacity?: number;
}

const BatchSchema = new Schema<IBatch>(
  {
    name: { type: String, required: true, trim: true },
    instituteId: {
      type: Schema.Types.ObjectId,
      ref: "Institute",
      required: true,
      index: true,
    },
    examinerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    inviteCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    maxSeats: { type: Number, default: 40 },
    isLocked: { type: Boolean, default: false },
    requireApproval: { type: Boolean, default: false },

    level: {
    type: String,
    enum: ["A1", "A2", "B1", "B2", "C1"],
    default: "A1",
    },
    maxCapacity: {
    type: Number,
    default: 30,
    min: 1,
    },
  },
  { timestamps: true }
);

const Batch: Model<IBatch> =
  mongoose.models.Batch || mongoose.model<IBatch>("Batch", BatchSchema);

export default Batch;
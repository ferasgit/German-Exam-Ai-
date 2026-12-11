import mongoose, { Schema, Document, Model } from "mongoose";

export interface IInstitute extends Document {
  name: string;
  code: string;
  plan: "starter" | "pro" | "enterprise";
  tokenBalance: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const InstituteSchema = new Schema<IInstitute>(
  {
    name: { type: String, required: true, trim: true },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    plan: {
      type: String,
      enum: ["starter", "pro", "enterprise"],
      default: "starter",
    },
    tokenBalance: { type: Number, default: 500 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const Institute: Model<IInstitute> =
  mongoose.models.Institute ||
  mongoose.model<IInstitute>("Institute", InstituteSchema);

export default Institute;
import mongoose, { Schema, type Document } from "mongoose";

export interface IReferralCode extends Document {
  walletAddress: string;
  code: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const referralCodeSchema = new Schema<IReferralCode>(
  {
    walletAddress: { type: String, required: true, unique: true },
    code: { type: String, required: true, unique: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const ReferralCode = mongoose.model<IReferralCode>("ReferralCode", referralCodeSchema);

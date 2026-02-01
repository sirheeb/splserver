import mongoose, { Schema, type Document } from "mongoose";

export interface IReferral extends Document {
  referrerWallet: string;
  referredWallet: string;
  referralCode: string;
  createdAt: Date;
  updatedAt: Date;
}

const referralSchema = new Schema<IReferral>(
  {
    referrerWallet: { type: String, required: true, index: true },
    referredWallet: { type: String, required: true, unique: true },
    referralCode: { type: String, required: true, index: true },
  },
  { timestamps: true }
);

export const Referral = mongoose.model<IReferral>("Referral", referralSchema);

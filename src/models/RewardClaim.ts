import mongoose, { Schema, type Document } from "mongoose";

export interface IRewardClaim extends Document {
  referrerWallet: string;
  amountLamports: number;
  status: string;
  txSignature?: string;
  createdAt: Date;
  updatedAt: Date;
}

const rewardClaimSchema = new Schema<IRewardClaim>(
  {
    referrerWallet: { type: String, required: true, index: true },
    amountLamports: { type: Number, required: true },
    status: { type: String, default: "pending" },
    txSignature: { type: String },
  },
  { timestamps: true }
);

export const RewardClaim = mongoose.model<IRewardClaim>("RewardClaim", rewardClaimSchema);

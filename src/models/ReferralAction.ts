import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface IReferralAction extends Document {
  referralId: Types.ObjectId;
  actionType: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const referralActionSchema = new Schema<IReferralAction>(
  {
    referralId: { type: Schema.Types.ObjectId, ref: "Referral", required: true, index: true },
    actionType: { type: String, required: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

export const ReferralAction = mongoose.model<IReferralAction>("ReferralAction", referralActionSchema);

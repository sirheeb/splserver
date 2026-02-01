import mongoose, { Schema, type Document } from "mongoose";

export interface INonce extends Document {
  walletAddress: string;
  nonce: string;
  createdAt: Date;
  updatedAt: Date;
}

const nonceSchema = new Schema<INonce>(
  {
    walletAddress: { type: String, required: true, unique: true },
    nonce: { type: String, required: true },
  },
  { timestamps: true }
);

nonceSchema.index({ createdAt: 1 }, { expireAfterSeconds: 300 });

export const Nonce = mongoose.model<INonce>("Nonce", nonceSchema);

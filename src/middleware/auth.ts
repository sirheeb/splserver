import type { Request, Response, NextFunction } from "express";
import nacl from "tweetnacl";
import bs58 from "bs58";
import { Nonce } from "../models/index.js";

export interface AuthenticatedRequest extends Request {
  walletAddress?: string;
}

export async function walletAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const signature = req.headers["x-signature"] as string | undefined;
    const walletAddress = req.headers["x-wallet"] as string | undefined;

    if (!signature || !walletAddress) {
      res.status(401).json({ error: "Missing authentication headers" });
      return;
    }

    const nonceRow = await Nonce.findOne({ walletAddress }).lean();

    if (!nonceRow) {
      res.status(401).json({ error: "No nonce found. Request a nonce first." });
      return;
    }

    const message = new TextEncoder().encode(nonceRow.nonce);
    const sig = bs58.decode(signature);
    const pubkey = bs58.decode(walletAddress);
    const valid = nacl.sign.detached.verify(message, sig, pubkey);

    if (!valid) {
      res.status(401).json({ error: "Invalid signature" });
      return;
    }

    // Delete used nonce (single-use)
    await Nonce.findOneAndDelete({ walletAddress });

    req.walletAddress = walletAddress;
    next();
  } catch {
    res.status(401).json({ error: "Signature verification failed" });
  }
}

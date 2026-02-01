import { Router } from "express";
import { walletAuth, type AuthenticatedRequest } from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimit.js";
import {
  generateNonce,
  createReferralCode,
  getCodeForWallet,
  registerReferral,
  getStats,
  trackAction,
  getLeaderboard,
} from "../services/referralService.js";

const router = Router();

// GET /api/referral/nonce?wallet=<address>
router.get("/nonce", authLimiter, async (req, res) => {
  try {
    const wallet = req.query.wallet as string;
    if (!wallet) {
      res.status(400).json({ error: "wallet query param required" });
      return;
    }
    const nonce = await generateNonce(wallet);
    res.json({ nonce });
  } catch (err) {
    console.error("nonce error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/referral/code - Generate referral code (auth required)
router.post("/code", walletAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const result = await createReferralCode(req.walletAddress!);
    res.json(result);
  } catch (err) {
    console.error("create code error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/referral/code?wallet=<address> - Look up code
router.get("/code", async (req, res) => {
  try {
    const wallet = req.query.wallet as string;
    if (!wallet) {
      res.status(400).json({ error: "wallet query param required" });
      return;
    }
    const code = await getCodeForWallet(wallet);
    if (!code) {
      res.status(404).json({ error: "No referral code found" });
      return;
    }
    res.json({ code });
  } catch (err) {
    console.error("get code error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/referral/register - Register a referral (auth required)
router.post("/register", walletAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { referralCode } = req.body;
    if (!referralCode) {
      res.status(400).json({ error: "referralCode required" });
      return;
    }
    const result = await registerReferral(req.walletAddress!, referralCode);
    if (!result.success) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    console.error("register error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/referral/stats - Get referral stats (auth required)
router.get("/stats", walletAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const stats = await getStats(req.walletAddress!);
    res.json(stats);
  } catch (err) {
    console.error("stats error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/referral/action - Track a referred user action (auth required)
router.post("/action", walletAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { actionType, metadata } = req.body;
    if (!actionType) {
      res.status(400).json({ error: "actionType required" });
      return;
    }
    const result = await trackAction(req.walletAddress!, actionType, metadata);
    if (!result.success) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    console.error("action error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/referral/leaderboard - Top referrers
router.get("/leaderboard", async (_req, res) => {
  try {
    const leaderboard = await getLeaderboard();
    res.json({ leaderboard });
  } catch (err) {
    console.error("leaderboard error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

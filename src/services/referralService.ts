import { nanoid } from "nanoid";
import { Nonce, ReferralCode, Referral, ReferralAction, RewardClaim } from "../models/index.js";

interface TierInfo {
  name: string;
  minReferrals: number;
  rewardPercent: number;
}

const TIERS: TierInfo[] = [
  { name: "Diamond", minReferrals: 200, rewardPercent: 5 },
  { name: "Gold", minReferrals: 50, rewardPercent: 3 },
  { name: "Silver", minReferrals: 10, rewardPercent: 2 },
  { name: "Bronze", minReferrals: 0, rewardPercent: 1 },
];

export function getTier(referralCount: number): TierInfo {
  return TIERS.find((t) => referralCount >= t.minReferrals) ?? TIERS[TIERS.length - 1];
}

export async function generateNonce(wallet: string): Promise<string> {
  const nonce = `Sign this message to authenticate with SPL Multisend:\n${nanoid(32)}\nTimestamp: ${Date.now()}`;
  await Nonce.findOneAndUpdate(
    { walletAddress: wallet },
    { nonce },
    { upsert: true }
  );
  return nonce;
}

export async function createReferralCode(wallet: string): Promise<{ code: string }> {
  const existing = await ReferralCode.findOne({ walletAddress: wallet }).lean();
  if (existing) return { code: existing.code };

  const code = nanoid(8);
  try {
    await ReferralCode.create({ walletAddress: wallet, code });
  } catch (err: any) {
    if (err.code === 11000) {
      const doc = await ReferralCode.findOne({ walletAddress: wallet }).lean();
      if (doc) return { code: doc.code };
    }
    throw err;
  }
  return { code };
}

export async function getCodeForWallet(wallet: string): Promise<string | null> {
  const row = await ReferralCode.findOne({ walletAddress: wallet, isActive: true }).lean();
  return row?.code ?? null;
}

export async function registerReferral(
  referredWallet: string,
  referralCode: string
): Promise<{ success: boolean; error?: string }> {
  const codeRow = await ReferralCode.findOne({ code: referralCode, isActive: true }).lean();
  if (!codeRow) return { success: false, error: "Invalid referral code" };
  if (codeRow.walletAddress === referredWallet) return { success: false, error: "Cannot refer yourself" };

  try {
    await Referral.create({
      referrerWallet: codeRow.walletAddress,
      referredWallet,
      referralCode,
    });
  } catch (err: any) {
    if (err.code === 11000) return { success: false, error: "Wallet already referred" };
    throw err;
  }

  return { success: true };
}

export async function getStats(wallet: string) {
  const [referralCount, recentReferrals, rewardAgg] = await Promise.all([
    Referral.countDocuments({ referrerWallet: wallet }),
    Referral.find({ referrerWallet: wallet })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
    RewardClaim.aggregate([
      { $match: { referrerWallet: wallet, status: "completed" } },
      { $group: { _id: null, total: { $sum: "$amountLamports" } } },
    ]),
  ]);

  const tier = getTier(referralCount);
  const totalRewards = rewardAgg.length > 0 ? rewardAgg[0].total : 0;

  return {
    referralCount,
    tier: tier.name,
    rewardPercent: tier.rewardPercent,
    nextTier: TIERS.find((t) => t.minReferrals > referralCount) ?? null,
    totalRewards,
    recentReferrals: recentReferrals.map((r) => ({
      referred_wallet: r.referredWallet,
      created_at: r.createdAt.toISOString(),
    })),
  };
}

export async function trackAction(
  referredWallet: string,
  actionType: string,
  metadata: Record<string, unknown> = {}
) {
  const referral = await Referral.findOne({ referredWallet }).lean();
  if (!referral) return { success: false, error: "No referral found" };

  await ReferralAction.create({
    referralId: referral._id,
    actionType,
    metadata,
  });

  return { success: true };
}

export async function getLeaderboard(limit = 20) {
  return Referral.aggregate([
    {
      $group: {
        _id: "$referrerWallet",
        count: { $sum: 1 },
        referralCode: { $first: "$referralCode" },
      },
    },
    { $sort: { count: -1 } },
    { $limit: limit },
    {
      $project: {
        _id: 0,
        wallet: "$_id",
        code: "$referralCode",
        count: 1,
      },
    },
  ]);
}

// Big 5 Tier System - Platform Fee Calculation
// Based on 90-day rolling earnings window
// This utility is shared between frontend and can be mirrored in edge functions

export type TierKey = "buffalo" | "rhino" | "leopard" | "elephant" | "lion";

export interface TierInfo {
  key: TierKey;
  label: string;
  emoji: string;
  fee: number; // Platform fee percentage
  minEarnings: number;
  maxEarnings: number;
  // Additional requirements
  completionRate: number;
  rating: number;
  maxStrikes: number;
}

// Tier thresholds based on 90-day rolling earnings (in ZAR)
export const tierThresholds: Record<TierKey, TierInfo> = {
  buffalo: {
    key: "buffalo",
    label: "Buffalo",
    emoji: "🐃",
    fee: 14,
    minEarnings: 0,
    maxEarnings: 5000,
    completionRate: 80,
    rating: 4.3,
    maxStrikes: 2,
  },
  rhino: {
    key: "rhino",
    label: "Rhino",
    emoji: "🦏",
    fee: 12,
    minEarnings: 5000,
    maxEarnings: 15000,
    completionRate: 85,
    rating: 4.4,
    maxStrikes: 2,
  },
  leopard: {
    key: "leopard",
    label: "Leopard",
    emoji: "🐆",
    fee: 10,
    minEarnings: 15000,
    maxEarnings: 35000,
    completionRate: 88,
    rating: 4.5,
    maxStrikes: 1,
  },
  elephant: {
    key: "elephant",
    label: "Elephant",
    emoji: "🐘",
    fee: 8,
    minEarnings: 35000,
    maxEarnings: 75000,
    completionRate: 90,
    rating: 4.6,
    maxStrikes: 0,
  },
  lion: {
    key: "lion",
    label: "Lion",
    emoji: "🦁",
    fee: 6,
    minEarnings: 75000,
    maxEarnings: Infinity,
    completionRate: 92,
    rating: 4.7,
    maxStrikes: 0,
  },
};

export const tierOrder: TierKey[] = ["buffalo", "rhino", "leopard", "elephant", "lion"];

/**
 * Get the tier key based on 90-day earnings only (primary calculation)
 */
export function getTierFromEarnings(earnings90Days: number): TierKey {
  for (let i = tierOrder.length - 1; i >= 0; i--) {
    const tierKey = tierOrder[i];
    if (earnings90Days >= tierThresholds[tierKey].minEarnings) {
      return tierKey;
    }
  }
  return "buffalo";
}

/**
 * Get the platform fee percentage based on 90-day earnings
 */
export function getPlatformFeePercent(earnings90Days: number): number {
  const tier = getTierFromEarnings(earnings90Days);
  return tierThresholds[tier].fee;
}

/**
 * Get full tier info based on 90-day earnings
 */
export function getTierInfo(earnings90Days: number): TierInfo {
  const tierKey = getTierFromEarnings(earnings90Days);
  return tierThresholds[tierKey];
}

/**
 * Calculate the platform fee amount for a given bid amount
 */
export function calculatePlatformFee(bidAmount: number, earnings90Days: number): number {
  const feePercent = getPlatformFeePercent(earnings90Days);
  return bidAmount * (feePercent / 100);
}

/**
 * Calculate what the tasker will receive after platform fee
 */
export function calculateTaskerEarnings(bidAmount: number, earnings90Days: number): number {
  const fee = calculatePlatformFee(bidAmount, earnings90Days);
  return bidAmount - fee;
}

/**
 * Get fee savings compared to base tier (Buffalo at 14%)
 */
export function getFeeSavingsPercent(earnings90Days: number): number {
  const currentFee = getPlatformFeePercent(earnings90Days);
  const baseFee = tierThresholds.buffalo.fee; // 14%
  return baseFee - currentFee;
}

/**
 * Calculate progress towards next tier (0-100%)
 */
export function getTierProgress(earnings90Days: number): { 
  progress: number; 
  currentTier: TierKey; 
  nextTier: TierKey | null; 
  earningsToNext: number;
} {
  const currentTier = getTierFromEarnings(earnings90Days);
  const currentTierInfo = tierThresholds[currentTier];
  const currentIndex = tierOrder.indexOf(currentTier);
  const nextTier = currentIndex < tierOrder.length - 1 ? tierOrder[currentIndex + 1] : null;
  
  if (!nextTier) {
    return { progress: 100, currentTier, nextTier: null, earningsToNext: 0 };
  }
  
  const nextTierInfo = tierThresholds[nextTier];
  const progressRange = nextTierInfo.minEarnings - currentTierInfo.minEarnings;
  const currentProgress = earnings90Days - currentTierInfo.minEarnings;
  const progress = Math.min((currentProgress / progressRange) * 100, 100);
  const earningsToNext = Math.max(nextTierInfo.minEarnings - earnings90Days, 0);
  
  return { progress, currentTier, nextTier, earningsToNext };
}

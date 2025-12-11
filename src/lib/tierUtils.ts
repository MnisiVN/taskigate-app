// Big 5 Tier System - Platform Fee Calculation
// This utility is shared between frontend and can be mirrored in edge functions

export type TierKey = "buffalo" | "rhino" | "leopard" | "elephant" | "lion";

export interface TierInfo {
  key: TierKey;
  label: string;
  emoji: string;
  fee: number; // Platform fee percentage
  minEarnings: number;
  maxEarnings: number;
}

// Tier thresholds based on total lifetime earnings (in ZAR)
export const tierThresholds: Record<TierKey, TierInfo> = {
  buffalo: {
    key: "buffalo",
    label: "Buffalo",
    emoji: "🐃",
    fee: 14,
    minEarnings: 0,
    maxEarnings: 5000,
  },
  rhino: {
    key: "rhino",
    label: "Rhino",
    emoji: "🦏",
    fee: 12,
    minEarnings: 5000,
    maxEarnings: 15000,
  },
  leopard: {
    key: "leopard",
    label: "Leopard",
    emoji: "🐆",
    fee: 10,
    minEarnings: 15000,
    maxEarnings: 35000,
  },
  elephant: {
    key: "elephant",
    label: "Elephant",
    emoji: "🐘",
    fee: 8,
    minEarnings: 35000,
    maxEarnings: 75000,
  },
  lion: {
    key: "lion",
    label: "Lion",
    emoji: "🦁",
    fee: 6,
    minEarnings: 75000,
    maxEarnings: Infinity,
  },
};

const tierOrder: TierKey[] = ["buffalo", "rhino", "leopard", "elephant", "lion"];

/**
 * Get the tier key based on total lifetime earnings
 */
export function getTierFromEarnings(totalEarnings: number): TierKey {
  for (let i = tierOrder.length - 1; i >= 0; i--) {
    const tierKey = tierOrder[i];
    if (totalEarnings >= tierThresholds[tierKey].minEarnings) {
      return tierKey;
    }
  }
  return "buffalo";
}

/**
 * Get the platform fee percentage based on total lifetime earnings
 */
export function getPlatformFeePercent(totalEarnings: number): number {
  const tier = getTierFromEarnings(totalEarnings);
  return tierThresholds[tier].fee;
}

/**
 * Get full tier info based on total lifetime earnings
 */
export function getTierInfo(totalEarnings: number): TierInfo {
  const tierKey = getTierFromEarnings(totalEarnings);
  return tierThresholds[tierKey];
}

/**
 * Calculate the platform fee amount for a given bid amount
 */
export function calculatePlatformFee(bidAmount: number, totalEarnings: number): number {
  const feePercent = getPlatformFeePercent(totalEarnings);
  return bidAmount * (feePercent / 100);
}

/**
 * Calculate what the tasker will receive after platform fee
 */
export function calculateTaskerEarnings(bidAmount: number, totalEarnings: number): number {
  const fee = calculatePlatformFee(bidAmount, totalEarnings);
  return bidAmount - fee;
}

/**
 * Get fee savings compared to base tier (Buffalo at 14%)
 */
export function getFeeSavingsPercent(totalEarnings: number): number {
  const currentFee = getPlatformFeePercent(totalEarnings);
  const baseFee = tierThresholds.buffalo.fee; // 14%
  return baseFee - currentFee;
}

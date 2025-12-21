// Big 5 Tier System - Platform Fee Calculation
// Based on 90-day rolling earnings window with additional requirements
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

export interface TierRequirements {
  earnings90Days: number;
  completionRate: number;
  rating: number;
  strikes: number;
}

export interface TierEligibility {
  earningsTier: TierKey;      // Tier based on earnings alone
  effectiveTier: TierKey;      // Actual tier after all requirements checked
  blockedBy: string[];         // Which requirements are blocking higher tier
  meetsAllRequirements: boolean;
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
 * Check if a tasker meets all requirements for a specific tier
 */
export function meetsTierRequirements(
  tierKey: TierKey,
  requirements: TierRequirements
): { meets: boolean; blockers: string[] } {
  const tier = tierThresholds[tierKey];
  const blockers: string[] = [];

  if (requirements.earnings90Days < tier.minEarnings) {
    blockers.push(`earnings (need R${tier.minEarnings.toLocaleString()})`);
  }
  if (requirements.completionRate < tier.completionRate) {
    blockers.push(`completion rate (need ${tier.completionRate}%)`);
  }
  if (requirements.rating < tier.rating) {
    blockers.push(`rating (need ${tier.rating}★)`);
  }
  if (requirements.strikes > tier.maxStrikes) {
    blockers.push(`strikes (max ${tier.maxStrikes} allowed)`);
  }

  return { meets: blockers.length === 0, blockers };
}

/**
 * Calculate the effective tier based on ALL requirements
 * The effective tier is the highest tier where ALL requirements are met
 */
export function calculateEffectiveTier(requirements: TierRequirements): TierEligibility {
  const earningsTier = getTierFromEarnings(requirements.earnings90Days);
  
  // Start from the earnings tier and work down until we find one where all requirements are met
  const earningsIndex = tierOrder.indexOf(earningsTier);
  let effectiveTier: TierKey = "buffalo";
  let blockedBy: string[] = [];

  // Check from earnings tier down to buffalo
  for (let i = earningsIndex; i >= 0; i--) {
    const tierKey = tierOrder[i];
    const { meets, blockers } = meetsTierRequirements(tierKey, requirements);
    
    if (meets) {
      effectiveTier = tierKey;
      break;
    } else if (i === earningsIndex) {
      // Only capture blockers at the earnings tier level
      blockedBy = blockers.filter(b => !b.includes("earnings"));
    }
  }

  const meetsAllRequirements = effectiveTier === earningsTier;

  return {
    earningsTier,
    effectiveTier,
    blockedBy,
    meetsAllRequirements,
  };
}

/**
 * Get the platform fee percentage based on 90-day earnings only
 * For backward compatibility - use calculateEffectiveTier for full requirements
 */
export function getPlatformFeePercent(earnings90Days: number): number {
  const tier = getTierFromEarnings(earnings90Days);
  return tierThresholds[tier].fee;
}

/**
 * Get the platform fee percentage based on ALL requirements
 */
export function getEffectivePlatformFeePercent(requirements: TierRequirements): number {
  const { effectiveTier } = calculateEffectiveTier(requirements);
  return tierThresholds[effectiveTier].fee;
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

/**
 * Calculate progress with effective tier (considering all requirements)
 */
export function getEffectiveTierProgress(requirements: TierRequirements): {
  progress: number;
  currentTier: TierKey;
  effectiveTier: TierKey;
  nextTier: TierKey | null;
  earningsToNext: number;
  blockedBy: string[];
  meetsAllRequirements: boolean;
} {
  const eligibility = calculateEffectiveTier(requirements);
  const basicProgress = getTierProgress(requirements.earnings90Days);
  
  return {
    ...basicProgress,
    effectiveTier: eligibility.effectiveTier,
    blockedBy: eligibility.blockedBy,
    meetsAllRequirements: eligibility.meetsAllRequirements,
  };
}

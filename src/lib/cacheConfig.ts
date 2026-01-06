/**
 * Centralized React Query caching configuration
 * 
 * Cache times are organized into 5 tiers based on data volatility:
 * - Tier 1 (STATIC): Admin-controlled data that rarely changes
 * - Tier 2 (PROFILE): User data that changes occasionally  
 * - Tier 3 (FINANCIAL): Important data requiring reasonable accuracy
 * - Tier 4 (TASK): Frequently changing data, often real-time synced
 * - Tier 5 (REALTIME): Near real-time critical data
 */

// Time constants in milliseconds
const SECONDS = 1000;
const MINUTES = 60 * SECONDS;
const HOURS = 60 * MINUTES;

// ============================================
// TIER 1: Static / Configuration Data
// Rarely changes, admin-controlled
// ============================================
export const CACHE_STATIC = {
  staleTime: 30 * MINUTES,
  gcTime: 60 * MINUTES,
} as const;

export const CACHE_STATIC_LONG = {
  staleTime: 60 * MINUTES,
  gcTime: 2 * HOURS,
} as const;

// ============================================
// TIER 2: Profile & User Data
// Changes occasionally, user-initiated
// ============================================
export const CACHE_PROFILE = {
  staleTime: 5 * MINUTES,
  gcTime: 15 * MINUTES,
} as const;

export const CACHE_PROFILE_LONG = {
  staleTime: 5 * MINUTES,
  gcTime: 30 * MINUTES,
} as const;

// ============================================
// TIER 3: Financial & Stats Data
// Important accuracy, often real-time synced
// ============================================
export const CACHE_FINANCIAL = {
  staleTime: 2 * MINUTES,
  gcTime: 10 * MINUTES,
} as const;

export const CACHE_FINANCIAL_LONG = {
  staleTime: 5 * MINUTES,
  gcTime: 30 * MINUTES,
} as const;

// ============================================
// TIER 4: Task & Bid Data
// Frequently changes, real-time synced
// Increased staleTime to reduce disruptive refetches
// ============================================
export const CACHE_TASK = {
  staleTime: 3 * MINUTES,
  gcTime: 10 * MINUTES,
} as const;

// ============================================
// TIER 5: Messages & Notifications
// Near real-time critical but non-disruptive
// Increased staleTime - realtime sync handles urgent updates
// ============================================
export const CACHE_REALTIME = {
  staleTime: 2 * MINUTES,
  gcTime: 5 * MINUTES,
} as const;

export const CACHE_REALTIME_SHORT = {
  staleTime: 1 * MINUTES,
  gcTime: 3 * MINUTES,
} as const;

// ============================================
// Default cache settings (used by QueryClient)
// ============================================
export const CACHE_DEFAULT = {
  staleTime: 3 * MINUTES,
  gcTime: 10 * MINUTES,
} as const;

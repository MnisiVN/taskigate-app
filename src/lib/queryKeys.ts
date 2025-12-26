/**
 * Centralized Query Key Factory
 * 
 * This file provides a single source of truth for all React Query keys.
 * Using this factory ensures consistent keys across the app and prevents
 * cache mismatches between queries, mutations, and invalidations.
 * 
 * Usage:
 *   import { queryKeys } from '@/lib/queryKeys';
 *   
 *   // In useQuery
 *   useQuery({ queryKey: queryKeys.tasks.detail(taskId), ... })
 *   
 *   // In invalidation
 *   queryClient.invalidateQueries({ queryKey: queryKeys.tasks.detail(taskId) })
 */

export const queryKeys = {
  // ============================================
  // Tasks
  // ============================================
  tasks: {
    all: ['tasks'] as const,
    lists: () => [...queryKeys.tasks.all, 'list'] as const,
    list: (filters: { status?: string; category?: string }) => 
      [...queryKeys.tasks.lists(), filters] as const,
    open: () => [...queryKeys.tasks.all, { status: 'open' }] as const,
    detail: (taskId: string) => [...queryKeys.tasks.all, taskId] as const,
    // Legacy key for backwards compatibility during migration
    detailLegacy: (taskId: string) => ['task-details', taskId] as const,
    myTasks: () => ['my-tasks'] as const,
    recommended: () => ['recommended-tasks'] as const,
    invited: () => ['invited-tasks'] as const,
    drafts: () => ['draft-tasks'] as const,
    awaitingPayment: () => ['tasks-awaiting-payment'] as const,
    similar: (taskId: string) => ['similar-tasks', taskId] as const,
    clientOpen: (userId: string) => ['client-open-tasks', userId] as const,
    recentlyCompleted: (userId: string) => ['recently-completed-tasks', userId] as const,
    search: (query: string) => ['task-search', query] as const,
    statusHistory: (taskId: string) => ['task-status-history', taskId] as const,
  },

  // ============================================
  // Bids
  // ============================================
  bids: {
    all: ['bids'] as const,
    byTask: (taskId: string) => [...queryKeys.bids.all, taskId] as const,
    stats: (taskId: string) => ['bid-stats', taskId] as const,
    userBidTaskIds: () => ['user-bid-task-ids'] as const,
  },

  // ============================================
  // Messages & Conversations
  // ============================================
  messages: {
    all: ['messages'] as const,
    byTask: (taskId: string) => ['task-messages', taskId] as const,
    conversations: () => ['task-conversations'] as const,
    conversationsByUser: (userId: string) => ['conversations', userId] as const,
    unread: (userId: string) => ['unread-messages', userId] as const,
    badgeUnread: (userId: string) => ['badge', 'unread-messages', userId] as const,
  },

  // ============================================
  // Escrow & Financial
  // ============================================
  escrow: {
    all: ['escrow'] as const,
    byTask: (taskId: string) => [...queryKeys.escrow.all, taskId] as const,
  },
  
  wallet: {
    all: ['wallet'] as const,
    byUser: (userId: string) => [...queryKeys.wallet.all, userId] as const,
    ledger: (userId: string) => ['wallet-ledger', userId] as const,
    analytics: (userId: string) => ['wallet-analytics', userId] as const,
  },

  tradeSafe: {
    balance: (userId: string) => ['tradesafe-balance', userId] as const,
    token: (userId: string) => ['tradesafe-token', userId] as const,
    monthlyEarnings: (userId: string) => ['tradesafe-monthly-earnings', userId] as const,
    weeklyEarnings: (userId: string) => ['tradesafe-weekly-earnings', userId] as const,
    ninetyDayEarnings: (userId: string) => ['tradesafe-90day-earnings', userId] as const,
    monthlySpending: (userId: string) => ['tradesafe-monthly-spending', userId] as const,
  },

  // ============================================
  // Profiles & Users
  // ============================================
  profiles: {
    all: ['profiles'] as const,
    byUser: (userId: string) => [...queryKeys.profiles.all, userId] as const,
    current: () => ['profile'] as const,
    stats: (userId: string) => ['profile-stats', userId] as const,
    completion: (userId: string) => ['profile-completion', userId] as const,
    kyc: (userId: string) => ['kyc-status', userId] as const,
    suspension: (userId: string) => ['suspension-status', userId] as const,
  },

  tasker: {
    details: (taskerId: string) => ['tasker-details', taskerId] as const,
    metrics: (taskerId: string) => ['tasker-metrics', taskerId] as const,
    metricsForTier: (taskerId: string) => ['tasker-metrics-tier', taskerId] as const,
    monthlyStats: (taskerId: string) => ['tasker-monthly-stats', taskerId] as const,
    totalEarnings: (taskerId: string) => ['tasker-total-earnings', taskerId] as const,
    availability: (taskerId: string) => ['tasker-availability', taskerId] as const,
    portfolio: (taskerId: string) => ['tasker-portfolio', taskerId] as const,
    skills: (taskerId: string) => ['tasker-skills', taskerId] as const,
    serviceAreas: (taskerId: string) => ['tasker-service-areas', taskerId] as const,
    byLocation: (location: string) => ['taskers-by-location', location] as const,
    favorites: (userId: string) => ['favorite-taskers', userId] as const,
  },

  // ============================================
  // Reviews & Ratings
  // ============================================
  reviews: {
    all: ['reviews'] as const,
    received: (userId: string) => ['reviews-received', userId] as const,
    pending: (userId: string) => ['pending-reviews', userId] as const,
    recent: (userId: string) => ['recent-reviews-received', userId] as const,
    liveRating: (userId: string) => ['live-rating', userId] as const,
    liveRatings: (userIds: string[]) => ['live-ratings', userIds] as const,
  },

  // ============================================
  // Notifications
  // ============================================
  notifications: {
    all: ['notifications'] as const,
    byUser: (userId: string) => [...queryKeys.notifications.all, userId] as const,
    unread: (userId: string) => ['unread-notifications', userId] as const,
  },

  // ============================================
  // Disputes & Amendments
  // ============================================
  disputes: {
    all: ['disputes'] as const,
    byUser: (userId: string) => [...queryKeys.disputes.all, userId] as const,
    byTask: (taskId: string) => ['dispute', taskId] as const,
  },

  amendments: {
    byTask: (taskId: string) => ['amendments', taskId] as const,
  },

  // ============================================
  // Service Categories & Templates
  // ============================================
  services: {
    categories: () => ['service-categories'] as const,
    subcategories: (categoryId?: number) => 
      categoryId ? ['service-subcategories', categoryId] : ['service-subcategories'] as const,
    priceHint: (subcategorySlug: string) => ['service-price-hint', subcategorySlug] as const,
    search: (searchTerm: string) => ['search-services', searchTerm] as const,
    templates: () => ['task-templates'] as const,
    trending: (limit?: number) => limit ? ['trending-services', limit] : ['trending-services'] as const,
    seasonal: () => ['seasonal-suggestions'] as const,
    personalized: (userId: string) => ['personalized-categories', userId] as const,
  },

  // ============================================
  // Leaderboard & Stats
  // ============================================
  leaderboard: {
    all: ['leaderboard'] as const,
    byPeriod: (period: string) => [...queryKeys.leaderboard.all, period] as const,
    topEarners: () => ['top-earners'] as const,
    topRatedInArea: (area: string) => ['top-rated-in-area', area] as const,
  },

  monthlyStats: {
    byUser: (userId: string) => ['monthly-stats', userId] as const,
  },

  taskMetrics: {
    byUser: (userId: string) => ['task-metrics', userId] as const,
  },

  // ============================================
  // Referrals
  // ============================================
  referrals: {
    byUser: (userId: string) => ['referrals', userId] as const,
    code: (userId: string) => ['referral-code', userId] as const,
    stats: (userId: string) => ['referral-stats', userId] as const,
  },

  // ============================================
  // Strikes
  // ============================================
  strikes: {
    byUser: (userId: string) => ['strikes', userId] as const,
    count: (userId: string) => ['strike-count', userId] as const,
  },

  // ============================================
  // Platform & Settings
  // ============================================
  platform: {
    settings: () => ['platform-settings'] as const,
  },

  // ============================================
  // Badge & Pending Actions
  // ============================================
  badge: {
    pendingActions: (userId?: string) => 
      userId ? ['badge', 'pending-actions', userId] : ['badge', 'pending-actions'] as const,
    pendingClient: (userId: string) => ['pending-client-actions', userId] as const,
    pendingTasker: (userId: string) => ['pending-tasker-actions', userId] as const,
  },

  // ============================================
  // Onboarding
  // ============================================
  onboarding: {
    status: (userId: string) => ['onboarding-status', userId] as const,
  },

  // ============================================
  // Success Stories
  // ============================================
  successStories: {
    all: () => ['success-stories'] as const,
  },
} as const;

// Type helper for extracting query key types
export type QueryKeys = typeof queryKeys;

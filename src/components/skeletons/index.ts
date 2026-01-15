// Task card skeletons
export { 
  TaskCardSkeleton, 
  TaskCardListSkeleton,
  MyTasksCardListSkeleton,
  TaskCardGridSkeleton,
  TaskCardHorizontalScrollSkeleton 
} from './TaskCardSkeleton';

// Home page skeletons
export {
  StatsCardSkeleton,
  StatsGridSkeleton,
  QuickActionsSkeleton,
  AttentionRequiredSkeleton,
  EarningsCardSkeleton,
  WalletBalanceSkeleton,
  SectionHeaderSkeleton,
  TaskSectionSkeleton,
  MonthStatsSkeleton,
  TierProgressSkeleton,
  CategoryScrollSkeleton,
  CompleteProfileSkeleton,
  TaskerHomeSkeleton,
  ClientHomeSkeleton,
} from './HomePageSkeleton';

// Profile skeletons
export {
  ProfileHeaderSkeleton,
  ProfileStatsSkeleton,
  ProfileSectionSkeleton,
  SkillsListSkeleton,
  PortfolioGridSkeleton,
  ProfilePageSkeleton,
  TaskerProfileSkeleton,
  ProfileMenuSkeleton,
} from './ProfileSkeleton';

// Messages skeletons
export {
  MessageBubbleSkeleton,
  MessageThreadSkeleton,
  ConversationListSkeleton,
  MessagesPageSkeleton,
} from './MessagesSkeleton';

// Task detail skeletons
export {
  TaskDetailHeaderSkeleton,
  PhotoCarouselSkeleton,
  TaskInfoSkeleton,
  TaskSectionCardSkeleton,
  PersonCardSkeleton,
  BidCardSkeleton,
  BidsPreviewSkeleton,
  TaskDetailSkeleton,
  BidDetailsSkeleton as BidDetailsPageSkeleton,
} from './TaskDetailSkeleton';

// Common skeletons
export {
  ReviewCardSkeleton,
  ReviewsListSkeleton,
  NotificationItemSkeleton,
  NotificationsListSkeleton,
  TransactionItemSkeleton,
  TransactionsListSkeleton,
  WalletPageSkeleton,
  TransactionsPageSkeleton,
  NotificationsPageSkeleton,
  CalendarPageSkeleton,
  LeaderboardPageSkeleton,
  MyReviewsPageSkeleton,
  FavoritesPageSkeleton,
  DisputesPageSkeleton,
  LeaderboardItemSkeleton,
  LeaderboardSkeleton,
  FormSkeleton,
  CategoryCardSkeleton,
  CategoriesGridSkeleton,
} from './CommonSkeletons';

// App shell skeletons
export {
  AppShellSkeleton,
  AdminShellSkeleton,
  AuthSkeleton,
  FormSkeleton as AppFormSkeleton,
} from './AppShellSkeleton';

// Re-export existing skeletons for convenience
export { Skeleton } from '@/components/ui/skeleton';
export { ConversationSkeleton, ConversationItemSkeleton } from '@/components/messages/ConversationSkeleton';
export { MessageSkeleton } from '@/components/messages/MessageSkeleton';
export { MetricCardSkeleton, MetricCardsScrollSkeleton } from '@/components/dashboard/MetricCardSkeleton';
export { DashboardCardSkeleton, QuickActionSkeleton } from '@/components/dashboard/DashboardCardSkeleton';
export { BidDetailsSkeleton } from '@/components/BidDetailsSkeleton';
export { TaskDetailsSkeleton } from '@/components/TaskDetailsSkeleton';

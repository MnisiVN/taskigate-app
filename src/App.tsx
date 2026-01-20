import React, { Suspense, lazy } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ScrollToTop } from "./components/ScrollToTop";
import { ThemeProvider } from "next-themes";
import { AuthProvider } from "./contexts/AuthContext";
import { FormModeProvider } from "./contexts/FormModeContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { useGlobalRealtimeSync } from "./hooks/useRealtimeSubscription";
import { useRoutePreload } from "./hooks/useRoutePreload";
import { useDataPrefetch } from "./hooks/useDataPrefetch";
import { OfflineIndicator } from "@/components/OfflineIndicator";
import { CACHE_DEFAULT } from "@/lib/cacheConfig";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { RouteAwareSkeleton } from "@/components/skeletons/RouteAwareSkeleton";
import { isLandingMode, isAppMode, isAdminMode, isFullMode, isAuthEnabled } from "@/lib/appMode";

// Eager-loaded pages (critical path)
// Index is lazy-loaded conditionally - not needed in landing mode (no auth checks)
const Index = isLandingMode ? () => null : lazy(() => import("./pages/Index"));
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";

// Lazy-loaded pages for code splitting
const Landing = lazy(() => import("./pages/Landing"));
const TaskerHome = lazy(() => import("./pages/TaskerHome"));
const Discover = lazy(() => import("./pages/Discover"));
const MyTasksRouter = lazy(() => import("./pages/MyTasksRouter"));
const TaskerMyTasks = lazy(() => import("./pages/TaskerMyTasks"));
const Messages = lazy(() => import("./pages/Messages"));
const Profile = lazy(() => import("./pages/Profile"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const Wallet = lazy(() => import("./pages/Wallet"));

const Transactions = lazy(() => import("./pages/Transactions"));
const Analytics = lazy(() => import("./pages/Analytics"));
const Calendar = lazy(() => import("./pages/Calendar"));
const Reviews = lazy(() => import("./pages/Reviews"));
const MyReviews = lazy(() => import("./pages/MyReviews"));
const Favorites = lazy(() => import("./pages/Favorites"));
const Disputes = lazy(() => import("./pages/Disputes"));
const NotificationsSettings = lazy(() => import("./pages/NotificationsSettings"));
const Notifications = lazy(() => import("./pages/Notifications"));
const Settings = lazy(() => import("./pages/Settings"));
const Support = lazy(() => import("./pages/Support"));
const Help = lazy(() => import("./pages/Help"));
const Install = lazy(() => import("./pages/Install"));
const TaskDetail = lazy(() => import("./pages/TaskDetail"));
const BidDetails = lazy(() => import("./pages/BidDetails"));
const TaskerProfile = lazy(() => import("./pages/TaskerProfile"));
const PostTask = lazy(() => import("./pages/PostTask"));
const PostTaskOptions = lazy(() => import("./pages/PostTaskOptions"));
const AllTemplates = lazy(() => import("./pages/AllTemplates"));
const TaskerOnboarding = lazy(() => import("./pages/TaskerOnboarding"));
const Leaderboard = lazy(() => import("./pages/Leaderboard"));
const TierProgress = lazy(() => import("./pages/TierProgress"));
const Categories = lazy(() => import("./pages/Categories"));
const Referrals = lazy(() => import("./pages/Referrals"));
const BrowseTaskers = lazy(() => import("./pages/BrowseTaskers"));
const IdentityVerification = lazy(() => import("./pages/IdentityVerification"));
const About = lazy(() => import("./pages/About"));
const Terms = lazy(() => import("./pages/Terms"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Contact = lazy(() => import("./pages/Contact"));
const FAQ = lazy(() => import("./pages/FAQ"));

// Admin pages
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const UsersManagement = lazy(() => import("./pages/admin/UsersManagement"));
const KYCVerification = lazy(() => import("./pages/admin/KYCVerification"));
const StrikesManagement = lazy(() => import("./pages/admin/StrikesManagement"));
const TasksManagement = lazy(() => import("./pages/admin/TasksManagement"));
const BidsManagement = lazy(() => import("./pages/admin/BidsManagement"));
const DisputesManagement = lazy(() => import("./pages/admin/DisputesManagement"));
const IssuesManagement = lazy(() => import("./pages/admin/IssuesManagement"));
const EscalationsManagement = lazy(() => import("./pages/admin/EscalationsManagement"));
const EscalationReview = lazy(() => import("./pages/admin/EscalationReview"));
const TaskTemplatesManagement = lazy(() => import("./pages/admin/TaskTemplatesManagement"));
const EscrowsManagement = lazy(() => import("./pages/admin/EscrowsManagement"));
const WalletsManagement = lazy(() => import("./pages/admin/WalletsManagement"));
const ReferralsManagement = lazy(() => import("./pages/admin/ReferralsManagement"));
const CategoriesManagement = lazy(() => import("./pages/admin/CategoriesManagement"));
const SubcategoriesManagement = lazy(() => import("./pages/admin/SubcategoriesManagement"));
const PriceHintsManagement = lazy(() => import("./pages/admin/PriceHintsManagement"));
const PlatformSettings = lazy(() => import("./pages/admin/PlatformSettings"));
const AuditLog = lazy(() => import("./pages/admin/AuditLog"));
const PlatformAnalytics = lazy(() => import("./pages/admin/PlatformAnalytics"));
const PlatformWalletHistory = lazy(() => import("./pages/admin/PlatformWalletHistory"));
const PlatformFinance = lazy(() => import("./pages/admin/PlatformFinance"));
const WebhookInbox = lazy(() => import("./pages/admin/WebhookInbox"));
const ReconciliationManagement = lazy(() => import("./pages/admin/ReconciliationManagement"));
const NotificationsManagement = lazy(() => import("./pages/admin/NotificationsManagement"));
const ReviewsManagement = lazy(() => import("./pages/admin/ReviewsManagement"));
const JobsManagement = lazy(() => import("./pages/admin/JobsManagement"));

// Page loading fallback:
// - Landing mode: simple spinner
// - Desktop (lg+): simple spinner (cleaner UX)
// - Mobile/Tablet: route-aware skeleton (reduces layout shift)
const PageLoadingFallback = () => {
  if (isLandingMode) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
      </div>
    );
  }
  return (
    <>
      {/* Desktop: spinner */}
      <div className="hidden lg:flex min-h-screen items-center justify-center bg-background">
        <div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
      </div>
      {/* Mobile/Tablet: route-aware skeleton */}
      <div className="lg:hidden">
        <RouteAwareSkeleton />
      </div>
    </>
  );
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      ...CACHE_DEFAULT,
      refetchOnWindowFocus: false,
      networkMode: 'offlineFirst',
      retry: (failureCount, error) => {
        if (!navigator.onLine) return false;
        if (error instanceof Error && error.message.includes('4')) return false;
        return failureCount < 3;
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    },
    mutations: {
      networkMode: 'offlineFirst',
    },
  },
});

// Component that initializes global realtime sync - only when auth is enabled
const GlobalRealtimeSync = ({ children }: { children: React.ReactNode }) => {
  // Only use the hook when auth is enabled (not in landing mode)
  if (isAuthEnabled) {
    return <GlobalRealtimeSyncWithHook>{children}</GlobalRealtimeSyncWithHook>;
  }
  return <>{children}</>;
};

// Separate component to ensure hooks are called unconditionally within this component
const GlobalRealtimeSyncWithHook = ({ children }: { children: React.ReactNode }) => {
  useGlobalRealtimeSync();
  return <>{children}</>;
};

// Component that handles route-based preloading (components + data)
const RoutePreloader = ({ children }: { children: React.ReactNode }) => {
  useRoutePreload();
  useDataPrefetch();
  return <>{children}</>;
};

// Routes are now organized per-mode for clarity and to prevent route bleeding

const App: React.FC = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <AuthProvider>
        <FormModeProvider>
          <GlobalRealtimeSync>
            <TooltipProvider>
              <OfflineIndicator />
              <Toaster />
              <Sonner />
              <BrowserRouter>
                <ScrollToTop />
                <RoutePreloader>
                  <Suspense fallback={<PageLoadingFallback />}>
                    <Routes>
                      {/* LANDING MODE: Only landing routes, redirect everything else */}
                      {isLandingMode && (
                        <>
                          {/* Explicit root redirect to prevent Index from mounting */}
                          <Route path="/" element={<Navigate to="/landing" replace />} />
                          <Route path="/landing" element={<Landing />} />
                          <Route path="/landing/about" element={<About />} />
                          <Route path="/landing/terms" element={<Terms />} />
                          <Route path="/landing/privacy" element={<Privacy />} />
                          <Route path="/landing/contact" element={<Contact />} />
                          <Route path="/landing/faq" element={<FAQ />} />
                          {/* All other routes redirect to landing */}
                          <Route path="*" element={<Navigate to="/landing" replace />} />
                        </>
                      )}

                      {/* ADMIN MODE: Auth + Admin routes only */}
                      {isAdminMode && (
                        <>
                          <Route path="/auth" element={<Auth />} />
                          <Route path="/admin" element={<AdminLayout />}>
                            <Route index element={<AdminDashboard />} />
                            <Route path="users" element={<UsersManagement />} />
                            <Route path="users/kyc" element={<KYCVerification />} />
                            <Route path="users/strikes" element={<StrikesManagement />} />
                            <Route path="tasks" element={<TasksManagement />} />
                            <Route path="tasks/bids" element={<BidsManagement />} />
                            <Route path="tasks/escalations" element={<EscalationsManagement />} />
                            <Route path="tasks/escalations/:taskId" element={<EscalationReview />} />
                            <Route path="tasks/disputes" element={<DisputesManagement />} />
                            <Route path="tasks/issues" element={<IssuesManagement />} />
                            <Route path="tasks/templates" element={<TaskTemplatesManagement />} />
                            <Route path="finance/platform" element={<PlatformFinance />} />
                            <Route path="finance/escrows" element={<EscrowsManagement />} />
                            <Route path="finance/wallets" element={<WalletsManagement />} />
                            <Route path="finance/referrals" element={<ReferralsManagement />} />
                            <Route path="finance/wallet-history" element={<PlatformWalletHistory />} />
                            <Route path="finance/reconciliation" element={<ReconciliationManagement />} />
                            <Route path="catalog/categories" element={<CategoriesManagement />} />
                            <Route path="catalog/subcategories" element={<SubcategoriesManagement />} />
                            <Route path="catalog/price-hints" element={<PriceHintsManagement />} />
                            <Route path="settings" element={<PlatformSettings />} />
                            <Route path="settings/audit" element={<AuditLog />} />
                            <Route path="analytics" element={<PlatformAnalytics />} />
                            <Route path="system/webhooks" element={<WebhookInbox />} />
                            <Route path="system/jobs" element={<JobsManagement />} />
                            <Route path="content/notifications" element={<NotificationsManagement />} />
                            <Route path="content/reviews" element={<ReviewsManagement />} />
                          </Route>
                          {/* All other routes redirect to admin */}
                          <Route path="*" element={<Navigate to="/admin" replace />} />
                        </>
                      )}

                      {/* APP MODE: All app routes, block admin */}
                      {isAppMode && (
                        <>
                          <Route path="/" element={<Index />} />
                          <Route path="/auth" element={<Auth />} />
                          <Route path="/tasker" element={<ProtectedRoute><TaskerHome /></ProtectedRoute>} />
                          <Route path="/tasker-onboarding" element={<ProtectedRoute><TaskerOnboarding /></ProtectedRoute>} />
                          <Route path="/discover" element={<ProtectedRoute><Discover /></ProtectedRoute>} />
                          <Route path="/tasks/:taskId" element={<ProtectedRoute><TaskDetail /></ProtectedRoute>} />
                          <Route path="/task/:taskId" element={<ProtectedRoute><TaskDetail /></ProtectedRoute>} />
                          <Route path="/bid/:bidId" element={<ProtectedRoute><BidDetails /></ProtectedRoute>} />
                          <Route path="/taskers/:taskerId" element={<ProtectedRoute><TaskerProfile /></ProtectedRoute>} />
                          <Route path="/post-task-options" element={<ProtectedRoute><PostTaskOptions /></ProtectedRoute>} />
                          <Route path="/post-task" element={<ProtectedRoute><PostTask /></ProtectedRoute>} />
                          <Route path="/all-templates" element={<ProtectedRoute><AllTemplates /></ProtectedRoute>} />
                          <Route path="/my-tasks" element={<ProtectedRoute><MyTasksRouter /></ProtectedRoute>} />
                          <Route path="/tasker-my-tasks" element={<ProtectedRoute><TaskerMyTasks /></ProtectedRoute>} />
                          <Route path="/messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
                          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                          <Route path="/profile-page" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
                          <Route path="/wallet" element={<ProtectedRoute><Wallet /></ProtectedRoute>} />
                          <Route path="/transactions" element={<ProtectedRoute><Transactions /></ProtectedRoute>} />
                          <Route path="/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
                          <Route path="/calendar" element={<ProtectedRoute><Calendar /></ProtectedRoute>} />
                          <Route path="/reviews" element={<ProtectedRoute><Reviews /></ProtectedRoute>} />
                          <Route path="/my-reviews" element={<ProtectedRoute><MyReviews /></ProtectedRoute>} />
                          <Route path="/favorites" element={<ProtectedRoute><Favorites /></ProtectedRoute>} />
                          <Route path="/disputes" element={<ProtectedRoute><Disputes /></ProtectedRoute>} />
                          <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
                          <Route path="/notifications-settings" element={<ProtectedRoute><NotificationsSettings /></ProtectedRoute>} />
                          <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
                          <Route path="/support" element={<ProtectedRoute><Support /></ProtectedRoute>} />
                          <Route path="/help" element={<ProtectedRoute><Help /></ProtectedRoute>} />
                          <Route path="/leaderboard" element={<ProtectedRoute><Leaderboard /></ProtectedRoute>} />
                          <Route path="/tier-progress" element={<ProtectedRoute><TierProgress /></ProtectedRoute>} />
                          <Route path="/categories" element={<ProtectedRoute><Categories /></ProtectedRoute>} />
                          <Route path="/referrals" element={<ProtectedRoute><Referrals /></ProtectedRoute>} />
                          <Route path="/browse-taskers" element={<ProtectedRoute><BrowseTaskers /></ProtectedRoute>} />
                          <Route path="/kyc" element={<ProtectedRoute><IdentityVerification /></ProtectedRoute>} />
                          <Route path="/identity-verification" element={<Navigate to="/kyc" replace />} />
                          <Route path="/install" element={<Install />} />
                          {/* Landing pages accessible in app mode too */}
                          <Route path="/landing" element={<Landing />} />
                          <Route path="/landing/about" element={<About />} />
                          <Route path="/landing/terms" element={<Terms />} />
                          <Route path="/landing/privacy" element={<Privacy />} />
                          <Route path="/landing/contact" element={<Contact />} />
                          <Route path="/landing/faq" element={<FAQ />} />
                          {/* Legacy redirects */}
                          <Route path="/about" element={<Navigate to="/landing/about" replace />} />
                          <Route path="/terms" element={<Navigate to="/landing/terms" replace />} />
                          <Route path="/privacy" element={<Navigate to="/landing/privacy" replace />} />
                          <Route path="/faq" element={<Navigate to="/landing/faq" replace />} />
                          {/* Block admin routes */}
                          <Route path="/admin/*" element={<Navigate to="/" replace />} />
                          <Route path="*" element={<NotFound />} />
                        </>
                      )}

                      {/* FULL MODE: All routes available */}
                      {isFullMode && (
                        <>
                          {/* Landing routes */}
                          <Route path="/landing" element={<Landing />} />
                          <Route path="/landing/about" element={<About />} />
                          <Route path="/landing/terms" element={<Terms />} />
                          <Route path="/landing/privacy" element={<Privacy />} />
                          <Route path="/landing/contact" element={<Contact />} />
                          <Route path="/landing/faq" element={<FAQ />} />
                          
                          {/* App routes */}
                          <Route path="/" element={<Index />} />
                          <Route path="/auth" element={<Auth />} />
                          <Route path="/tasker" element={<ProtectedRoute><TaskerHome /></ProtectedRoute>} />
                          <Route path="/tasker-onboarding" element={<ProtectedRoute><TaskerOnboarding /></ProtectedRoute>} />
                          <Route path="/discover" element={<ProtectedRoute><Discover /></ProtectedRoute>} />
                          <Route path="/tasks/:taskId" element={<ProtectedRoute><TaskDetail /></ProtectedRoute>} />
                          <Route path="/task/:taskId" element={<ProtectedRoute><TaskDetail /></ProtectedRoute>} />
                          <Route path="/bid/:bidId" element={<ProtectedRoute><BidDetails /></ProtectedRoute>} />
                          <Route path="/taskers/:taskerId" element={<ProtectedRoute><TaskerProfile /></ProtectedRoute>} />
                          <Route path="/post-task-options" element={<ProtectedRoute><PostTaskOptions /></ProtectedRoute>} />
                          <Route path="/post-task" element={<ProtectedRoute><PostTask /></ProtectedRoute>} />
                          <Route path="/all-templates" element={<ProtectedRoute><AllTemplates /></ProtectedRoute>} />
                          <Route path="/my-tasks" element={<ProtectedRoute><MyTasksRouter /></ProtectedRoute>} />
                          <Route path="/tasker-my-tasks" element={<ProtectedRoute><TaskerMyTasks /></ProtectedRoute>} />
                          <Route path="/messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
                          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                          <Route path="/profile-page" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
                          <Route path="/wallet" element={<ProtectedRoute><Wallet /></ProtectedRoute>} />
                          <Route path="/transactions" element={<ProtectedRoute><Transactions /></ProtectedRoute>} />
                          <Route path="/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
                          <Route path="/calendar" element={<ProtectedRoute><Calendar /></ProtectedRoute>} />
                          <Route path="/reviews" element={<ProtectedRoute><Reviews /></ProtectedRoute>} />
                          <Route path="/my-reviews" element={<ProtectedRoute><MyReviews /></ProtectedRoute>} />
                          <Route path="/favorites" element={<ProtectedRoute><Favorites /></ProtectedRoute>} />
                          <Route path="/disputes" element={<ProtectedRoute><Disputes /></ProtectedRoute>} />
                          <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
                          <Route path="/notifications-settings" element={<ProtectedRoute><NotificationsSettings /></ProtectedRoute>} />
                          <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
                          <Route path="/support" element={<ProtectedRoute><Support /></ProtectedRoute>} />
                          <Route path="/help" element={<ProtectedRoute><Help /></ProtectedRoute>} />
                          <Route path="/leaderboard" element={<ProtectedRoute><Leaderboard /></ProtectedRoute>} />
                          <Route path="/tier-progress" element={<ProtectedRoute><TierProgress /></ProtectedRoute>} />
                          <Route path="/categories" element={<ProtectedRoute><Categories /></ProtectedRoute>} />
                          <Route path="/referrals" element={<ProtectedRoute><Referrals /></ProtectedRoute>} />
                          <Route path="/browse-taskers" element={<ProtectedRoute><BrowseTaskers /></ProtectedRoute>} />
                          <Route path="/kyc" element={<ProtectedRoute><IdentityVerification /></ProtectedRoute>} />
                          <Route path="/identity-verification" element={<Navigate to="/kyc" replace />} />
                          <Route path="/install" element={<Install />} />
                          {/* Legacy redirects */}
                          <Route path="/about" element={<Navigate to="/landing/about" replace />} />
                          <Route path="/terms" element={<Navigate to="/landing/terms" replace />} />
                          <Route path="/privacy" element={<Navigate to="/landing/privacy" replace />} />
                          <Route path="/faq" element={<Navigate to="/landing/faq" replace />} />
                          
                          {/* Admin routes */}
                          <Route path="/admin" element={<AdminLayout />}>
                            <Route index element={<AdminDashboard />} />
                            <Route path="users" element={<UsersManagement />} />
                            <Route path="users/kyc" element={<KYCVerification />} />
                            <Route path="users/strikes" element={<StrikesManagement />} />
                            <Route path="tasks" element={<TasksManagement />} />
                            <Route path="tasks/bids" element={<BidsManagement />} />
                            <Route path="tasks/escalations" element={<EscalationsManagement />} />
                            <Route path="tasks/escalations/:taskId" element={<EscalationReview />} />
                            <Route path="tasks/disputes" element={<DisputesManagement />} />
                            <Route path="tasks/issues" element={<IssuesManagement />} />
                            <Route path="tasks/templates" element={<TaskTemplatesManagement />} />
                            <Route path="finance/platform" element={<PlatformFinance />} />
                            <Route path="finance/escrows" element={<EscrowsManagement />} />
                            <Route path="finance/wallets" element={<WalletsManagement />} />
                            <Route path="finance/referrals" element={<ReferralsManagement />} />
                            <Route path="finance/wallet-history" element={<PlatformWalletHistory />} />
                            <Route path="finance/reconciliation" element={<ReconciliationManagement />} />
                            <Route path="catalog/categories" element={<CategoriesManagement />} />
                            <Route path="catalog/subcategories" element={<SubcategoriesManagement />} />
                            <Route path="catalog/price-hints" element={<PriceHintsManagement />} />
                            <Route path="settings" element={<PlatformSettings />} />
                            <Route path="settings/audit" element={<AuditLog />} />
                            <Route path="analytics" element={<PlatformAnalytics />} />
                            <Route path="system/webhooks" element={<WebhookInbox />} />
                            <Route path="system/jobs" element={<JobsManagement />} />
                            <Route path="content/notifications" element={<NotificationsManagement />} />
                            <Route path="content/reviews" element={<ReviewsManagement />} />
                          </Route>
                          
                          <Route path="*" element={<NotFound />} />
                        </>
                      )}
                    </Routes>
                  </Suspense>
                </RoutePreloader>
              </BrowserRouter>
            </TooltipProvider>
          </GlobalRealtimeSync>
        </FormModeProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;

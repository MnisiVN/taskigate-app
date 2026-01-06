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
import { Loader2 } from "lucide-react";
import { OfflineIndicator } from "@/components/OfflineIndicator";
import { CACHE_DEFAULT } from "@/lib/cacheConfig";

// Eager-loaded pages (critical path)
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";

// Lazy-loaded pages for code splitting
const TaskerHome = lazy(() => import("./pages/TaskerHome"));
const Discover = lazy(() => import("./pages/Discover"));
const MyTasksRouter = lazy(() => import("./pages/MyTasksRouter"));
const TaskerMyTasks = lazy(() => import("./pages/TaskerMyTasks"));
const Messages = lazy(() => import("./pages/Messages"));
const Profile = lazy(() => import("./pages/Profile"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const Wallet = lazy(() => import("./pages/Wallet"));
const Payments = lazy(() => import("./pages/Payments"));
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

// Page loading fallback component - matches ProtectedRoute spinner exactly
const PageLoadingFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <Loader2 className="h-8 w-8 animate-spin text-primary" />
  </div>
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      ...CACHE_DEFAULT,
      refetchOnWindowFocus: false,
      // Keep showing cached data when offline
      networkMode: 'offlineFirst',
      retry: (failureCount, error) => {
        // Don't retry when offline
        if (!navigator.onLine) return false;
        // Don't retry on 4xx errors
        if (error instanceof Error && error.message.includes('4')) return false;
        return failureCount < 3;
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    },
    mutations: {
      // Queue mutations when offline
      networkMode: 'offlineFirst',
    },
  },
});


// Component that initializes global realtime sync - must be inside AuthProvider
const GlobalRealtimeSync = ({ children }: { children: React.ReactNode }) => {
  useGlobalRealtimeSync();
  return <>{children}</>;
};

// Component that handles route-based preloading (components + data)
const RoutePreloader = ({ children }: { children: React.ReactNode }) => {
  useRoutePreload(); // Preload route components
  useDataPrefetch(); // Prefetch data for likely routes
  return <>{children}</>;
};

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
                      <Route path="/payments" element={<ProtectedRoute><Payments /></ProtectedRoute>} />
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
                      {/* Redirect old route to new one */}
                      <Route path="/identity-verification" element={<Navigate to="/kyc" replace />} />
                      <Route path="/install" element={<Install />} />
                      {/* Admin Routes */}
                      <Route path="/admin" element={<ProtectedRoute requiredRole="admin"><AdminDashboard /></ProtectedRoute>} />
                      <Route path="/admin/users" element={<ProtectedRoute requiredRole="admin"><UsersManagement /></ProtectedRoute>} />
                      <Route path="/admin/users/kyc" element={<ProtectedRoute requiredRole="admin"><KYCVerification /></ProtectedRoute>} />
                      <Route path="/admin/users/strikes" element={<ProtectedRoute requiredRole="admin"><StrikesManagement /></ProtectedRoute>} />
                      <Route path="/admin/tasks" element={<ProtectedRoute requiredRole="admin"><TasksManagement /></ProtectedRoute>} />
                      <Route path="/admin/tasks/bids" element={<ProtectedRoute requiredRole="admin"><BidsManagement /></ProtectedRoute>} />
                      <Route path="/admin/tasks/escalations" element={<ProtectedRoute requiredRole="admin"><EscalationsManagement /></ProtectedRoute>} />
                      <Route path="/admin/tasks/escalations/:taskId" element={<ProtectedRoute requiredRole="admin"><EscalationReview /></ProtectedRoute>} />
                      <Route path="/admin/tasks/disputes" element={<ProtectedRoute requiredRole="admin"><DisputesManagement /></ProtectedRoute>} />
                      <Route path="/admin/tasks/issues" element={<ProtectedRoute requiredRole="admin"><IssuesManagement /></ProtectedRoute>} />
                      <Route path="/admin/tasks/templates" element={<ProtectedRoute requiredRole="admin"><TaskTemplatesManagement /></ProtectedRoute>} />
                      <Route path="/admin/finance/platform" element={<ProtectedRoute requiredRole="admin"><PlatformFinance /></ProtectedRoute>} />
                      <Route path="/admin/finance/escrows" element={<ProtectedRoute requiredRole="admin"><EscrowsManagement /></ProtectedRoute>} />
                      <Route path="/admin/finance/wallets" element={<ProtectedRoute requiredRole="admin"><WalletsManagement /></ProtectedRoute>} />
                      <Route path="/admin/finance/referrals" element={<ProtectedRoute requiredRole="admin"><ReferralsManagement /></ProtectedRoute>} />
                      <Route path="/admin/catalog/categories" element={<ProtectedRoute requiredRole="admin"><CategoriesManagement /></ProtectedRoute>} />
                      <Route path="/admin/catalog/subcategories" element={<ProtectedRoute requiredRole="admin"><SubcategoriesManagement /></ProtectedRoute>} />
                      <Route path="/admin/catalog/price-hints" element={<ProtectedRoute requiredRole="admin"><PriceHintsManagement /></ProtectedRoute>} />
                      <Route path="/admin/settings" element={<ProtectedRoute requiredRole="admin"><PlatformSettings /></ProtectedRoute>} />
                      <Route path="/admin/settings/audit" element={<ProtectedRoute requiredRole="admin"><AuditLog /></ProtectedRoute>} />
                      <Route path="/admin/analytics" element={<ProtectedRoute requiredRole="admin"><PlatformAnalytics /></ProtectedRoute>} />
                      <Route path="/admin/finance/wallet-history" element={<ProtectedRoute requiredRole="admin"><PlatformWalletHistory /></ProtectedRoute>} />
                      <Route path="/admin/finance/reconciliation" element={<ProtectedRoute requiredRole="admin"><ReconciliationManagement /></ProtectedRoute>} />
                      <Route path="/admin/system/webhooks" element={<ProtectedRoute requiredRole="admin"><WebhookInbox /></ProtectedRoute>} />
                      <Route path="/admin/system/jobs" element={<ProtectedRoute requiredRole="admin"><JobsManagement /></ProtectedRoute>} />
                      <Route path="/admin/content/notifications" element={<ProtectedRoute requiredRole="admin"><NotificationsManagement /></ProtectedRoute>} />
                      <Route path="/admin/content/reviews" element={<ProtectedRoute requiredRole="admin"><ReviewsManagement /></ProtectedRoute>} />
                      {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                      <Route path="*" element={<NotFound />} />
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

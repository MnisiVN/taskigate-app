import React, { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ScrollToTop } from "@/components/ScrollToTop";
import { RouteAwareSkeleton } from "@/components/skeletons/RouteAwareSkeleton";
import { AppProviders } from "@/app/AppProviders";
import { OfflineIndicator } from "@/components/OfflineIndicator";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useDataPrefetch } from "@/hooks/useDataPrefetch";
import { useRoutePreload } from "@/hooks/useRoutePreload";
import { useGlobalRealtimeSync } from "@/hooks/useRealtimeSubscription";
import Auth from "@/pages/Auth";
import NotFound from "@/pages/NotFound";

const Index = lazy(() => import("@/pages/Index"));
const TaskerHome = lazy(() => import("@/pages/TaskerHome"));
const Discover = lazy(() => import("@/pages/Discover"));
const MyTasksRouter = lazy(() => import("@/pages/MyTasksRouter"));
const TaskerMyTasks = lazy(() => import("@/pages/TaskerMyTasks"));
const Messages = lazy(() => import("@/pages/Messages"));
const Profile = lazy(() => import("@/pages/Profile"));
const ProfilePage = lazy(() => import("@/pages/ProfilePage"));
const Wallet = lazy(() => import("@/pages/Wallet"));
const Transactions = lazy(() => import("@/pages/Transactions"));
const Analytics = lazy(() => import("@/pages/Analytics"));
const Calendar = lazy(() => import("@/pages/Calendar"));
const Reviews = lazy(() => import("@/pages/Reviews"));
const MyReviews = lazy(() => import("@/pages/MyReviews"));
const Favorites = lazy(() => import("@/pages/Favorites"));
const Disputes = lazy(() => import("@/pages/Disputes"));
const NotificationsSettings = lazy(() => import("@/pages/NotificationsSettings"));
const Notifications = lazy(() => import("@/pages/Notifications"));
const Settings = lazy(() => import("@/pages/Settings"));
const Support = lazy(() => import("@/pages/Support"));
const Help = lazy(() => import("@/pages/Help"));
const Install = lazy(() => import("@/pages/Install"));
const TaskDetail = lazy(() => import("@/pages/TaskDetail"));
const BidDetails = lazy(() => import("@/pages/BidDetails"));
const TaskerProfile = lazy(() => import("@/pages/TaskerProfile"));
const PostTask = lazy(() => import("@/pages/PostTask"));
const PostTaskOptions = lazy(() => import("@/pages/PostTaskOptions"));
const AllTemplates = lazy(() => import("@/pages/AllTemplates"));
const TaskerOnboarding = lazy(() => import("@/pages/TaskerOnboarding"));
const Leaderboard = lazy(() => import("@/pages/Leaderboard"));
const TierProgress = lazy(() => import("@/pages/TierProgress"));
const Categories = lazy(() => import("@/pages/Categories"));
const Referrals = lazy(() => import("@/pages/Referrals"));
const BrowseTaskers = lazy(() => import("@/pages/BrowseTaskers"));
const IdentityVerification = lazy(() => import("@/pages/IdentityVerification"));

const PageFallback = () => (
  <div className="hidden lg:flex min-h-screen items-center justify-center bg-background">
    <div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
  </div>
);

const RoutePreloader = ({ children }: { children: React.ReactNode }) => {
  useRoutePreload();
  useDataPrefetch();
  return <>{children}</>;
};

const GlobalRealtimeSync = ({ children }: { children: React.ReactNode }) => {
  useGlobalRealtimeSync();
  return <>{children}</>;
};

export const AppClient: React.FC = () => (
  <AppProviders enableAuth enableFormMode>
    <GlobalRealtimeSync>
      <BrowserRouter>
        <ScrollToTop />
        <RoutePreloader>
          <Suspense
            fallback={
              <>
                <PageFallback />
                <div className="lg:hidden">
                  <RouteAwareSkeleton />
                </div>
              </>
            }
          >
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/auth" element={<Auth />} />
              <Route
                path="/tasker"
                element={
                  <ProtectedRoute>
                    <TaskerHome />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/tasker-onboarding"
                element={
                  <ProtectedRoute>
                    <TaskerOnboarding />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/discover"
                element={
                  <ProtectedRoute>
                    <Discover />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/tasks/:taskId"
                element={
                  <ProtectedRoute>
                    <TaskDetail />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/task/:taskId"
                element={
                  <ProtectedRoute>
                    <TaskDetail />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/bid/:bidId"
                element={
                  <ProtectedRoute>
                    <BidDetails />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/taskers/:taskerId"
                element={
                  <ProtectedRoute>
                    <TaskerProfile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/post-task-options"
                element={
                  <ProtectedRoute>
                    <PostTaskOptions />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/post-task"
                element={
                  <ProtectedRoute>
                    <PostTask />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/all-templates"
                element={
                  <ProtectedRoute>
                    <AllTemplates />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-tasks"
                element={
                  <ProtectedRoute>
                    <MyTasksRouter />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/tasker-my-tasks"
                element={
                  <ProtectedRoute>
                    <TaskerMyTasks />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/messages"
                element={
                  <ProtectedRoute>
                    <Messages />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile-page"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/wallet"
                element={
                  <ProtectedRoute>
                    <Wallet />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/transactions"
                element={
                  <ProtectedRoute>
                    <Transactions />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/analytics"
                element={
                  <ProtectedRoute>
                    <Analytics />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/calendar"
                element={
                  <ProtectedRoute>
                    <Calendar />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/reviews"
                element={
                  <ProtectedRoute>
                    <Reviews />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-reviews"
                element={
                  <ProtectedRoute>
                    <MyReviews />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/favorites"
                element={
                  <ProtectedRoute>
                    <Favorites />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/disputes"
                element={
                  <ProtectedRoute>
                    <Disputes />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/notifications"
                element={
                  <ProtectedRoute>
                    <Notifications />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/notifications-settings"
                element={
                  <ProtectedRoute>
                    <NotificationsSettings />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute>
                    <Settings />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/support"
                element={
                  <ProtectedRoute>
                    <Support />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/help"
                element={
                  <ProtectedRoute>
                    <Help />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/leaderboard"
                element={
                  <ProtectedRoute>
                    <Leaderboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/tier-progress"
                element={
                  <ProtectedRoute>
                    <TierProgress />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/categories"
                element={
                  <ProtectedRoute>
                    <Categories />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/referrals"
                element={
                  <ProtectedRoute>
                    <Referrals />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/browse-taskers"
                element={
                  <ProtectedRoute>
                    <BrowseTaskers />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/kyc"
                element={
                  <ProtectedRoute>
                    <IdentityVerification />
                  </ProtectedRoute>
                }
              />
              <Route path="/identity-verification" element={<Navigate to="/kyc" replace />} />
              <Route path="/install" element={<Install />} />
              <Route path="/admin/*" element={<Navigate to="/" replace />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </RoutePreloader>
      </BrowserRouter>
      <OfflineIndicator />
    </GlobalRealtimeSync>
  </AppProviders>
);

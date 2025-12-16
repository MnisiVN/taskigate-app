import React from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import TaskerHome from "./pages/TaskerHome";
import Discover from "./pages/Discover";
import MyTasks from "./pages/MyTasks";
import MyTasksRouter from "./pages/MyTasksRouter";
import TaskerMyTasks from "./pages/TaskerMyTasks";
import Messages from "./pages/Messages";
import Profile from "./pages/Profile";
import ProfilePage from "./pages/ProfilePage";
import Wallet from "./pages/Wallet";
import Payments from "./pages/Payments";
import Transactions from "./pages/Transactions";
import Analytics from "./pages/Analytics";
import Calendar from "./pages/Calendar";
import Reviews from "./pages/Reviews";
import Favorites from "./pages/Favorites";
import Disputes from "./pages/Disputes";
import NotificationsSettings from "./pages/NotificationsSettings";
import Notifications from "./pages/Notifications";
import Settings from "./pages/Settings";
import Support from "./pages/Support";
import Install from "./pages/Install";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import TaskDetail from "./pages/TaskDetail";
import BidDetails from "./pages/BidDetails";
import TaskerProfile from "./pages/TaskerProfile";
import PostTask from "./pages/PostTask";
import PostTaskOptions from "./pages/PostTaskOptions";
import AllTemplates from "./pages/AllTemplates";
import TaskerOnboarding from "./pages/TaskerOnboarding";
import Leaderboard from "./pages/Leaderboard";
import TierProgress from "./pages/TierProgress";
import Categories from "./pages/Categories";
import { AuthProvider } from "./contexts/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { useGlobalRealtimeSync } from "./hooks/useRealtimeSubscription";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 2 * 60 * 1000, // 2 minutes default
      gcTime: 10 * 60 * 1000, // 10 minutes garbage collection
      refetchOnWindowFocus: false, // Disable automatic refetch on window focus
      retry: (failureCount, error) => {
        // Don't retry on 4xx errors
        if (error instanceof Error && error.message.includes('4')) return false;
        return failureCount < 3;
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    },
  },
});

// Component that initializes global realtime sync after auth is available
const GlobalRealtimeSync = ({ children }: { children: React.ReactNode }) => {
  useGlobalRealtimeSync();
  return <>{children}</>;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <GlobalRealtimeSync>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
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
              <Route path="/favorites" element={<ProtectedRoute><Favorites /></ProtectedRoute>} />
              <Route path="/disputes" element={<ProtectedRoute><Disputes /></ProtectedRoute>} />
              <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
              <Route path="/notifications-settings" element={<ProtectedRoute><NotificationsSettings /></ProtectedRoute>} />
              <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
              <Route path="/support" element={<ProtectedRoute><Support /></ProtectedRoute>} />
              <Route path="/leaderboard" element={<ProtectedRoute><Leaderboard /></ProtectedRoute>} />
              <Route path="/tier-progress" element={<ProtectedRoute><TierProgress /></ProtectedRoute>} />
              <Route path="/categories" element={<ProtectedRoute><Categories /></ProtectedRoute>} />
              <Route path="/install" element={<Install />} />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </GlobalRealtimeSync>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;

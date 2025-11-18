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
import Messages from "./pages/Messages";
import Profile from "./pages/Profile";
import Install from "./pages/Install";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import TaskDetail from "./pages/TaskDetail";
import BidDetails from "./pages/BidDetails";
import TaskerProfile from "./pages/TaskerProfile";
import PostTask from "./pages/PostTask";
import TaskerOnboarding from "./pages/TaskerOnboarding";
import { AuthProvider } from "./contexts/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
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
            <Route path="/post-task" element={<ProtectedRoute><PostTask /></ProtectedRoute>} />
            <Route path="/my-tasks" element={<ProtectedRoute><MyTasksRouter /></ProtectedRoute>} />
            <Route path="/messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/install" element={<Install />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;

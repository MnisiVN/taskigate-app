import React, { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ScrollToTop } from "@/components/ScrollToTop";
import { RouteAwareSkeleton } from "@/components/skeletons/RouteAwareSkeleton";
import { AppProviders } from "@/app/AppProviders";
import { AdminLayout } from "@/components/admin/AdminLayout";
import Auth from "@/pages/Auth";

const AdminDashboard = lazy(() => import("@/pages/admin/AdminDashboard"));
const UsersManagement = lazy(() => import("@/pages/admin/UsersManagement"));
const KYCVerification = lazy(() => import("@/pages/admin/KYCVerification"));
const StrikesManagement = lazy(() => import("@/pages/admin/StrikesManagement"));
const TasksManagement = lazy(() => import("@/pages/admin/TasksManagement"));
const BidsManagement = lazy(() => import("@/pages/admin/BidsManagement"));
const EscalationsManagement = lazy(() => import("@/pages/admin/EscalationsManagement"));
const EscalationReview = lazy(() => import("@/pages/admin/EscalationReview"));
const DisputesManagement = lazy(() => import("@/pages/admin/DisputesManagement"));
const IssuesManagement = lazy(() => import("@/pages/admin/IssuesManagement"));
const TaskTemplatesManagement = lazy(() => import("@/pages/admin/TaskTemplatesManagement"));
const PlatformFinance = lazy(() => import("@/pages/admin/PlatformFinance"));
const EscrowsManagement = lazy(() => import("@/pages/admin/EscrowsManagement"));
const WalletsManagement = lazy(() => import("@/pages/admin/WalletsManagement"));
const ReferralsManagement = lazy(() => import("@/pages/admin/ReferralsManagement"));
const PlatformWalletHistory = lazy(
  () => import("@/pages/admin/PlatformWalletHistory")
);
const ReconciliationManagement = lazy(
  () => import("@/pages/admin/ReconciliationManagement")
);
const CategoriesManagement = lazy(() => import("@/pages/admin/CategoriesManagement"));
const SubcategoriesManagement = lazy(
  () => import("@/pages/admin/SubcategoriesManagement")
);
const PriceHintsManagement = lazy(
  () => import("@/pages/admin/PriceHintsManagement")
);
const PlatformSettings = lazy(() => import("@/pages/admin/PlatformSettings"));
const AuditLog = lazy(() => import("@/pages/admin/AuditLog"));
const PlatformAnalytics = lazy(() => import("@/pages/admin/PlatformAnalytics"));
const WebhookInbox = lazy(() => import("@/pages/admin/WebhookInbox"));
const JobsManagement = lazy(() => import("@/pages/admin/JobsManagement"));
const NotificationsManagement = lazy(
  () => import("@/pages/admin/NotificationsManagement")
);
const ReviewsManagement = lazy(() => import("@/pages/admin/ReviewsManagement"));

const AdminFallback = () => (
  <div className="hidden lg:flex min-h-screen items-center justify-center bg-background">
    <div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
  </div>
);

export const AppAdmin: React.FC = () => (
  <AppProviders enableAuth>
    <BrowserRouter>
      <ScrollToTop />
      <Suspense
        fallback={
          <>
            <AdminFallback />
            <div className="lg:hidden">
              <RouteAwareSkeleton />
            </div>
          </>
        }
      >
        <Routes>
          <Route path="/" element={<Navigate to="/admin" replace />} />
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
            <Route
              path="finance/reconciliation"
              element={<ReconciliationManagement />}
            />
            <Route path="catalog/categories" element={<CategoriesManagement />} />
            <Route
              path="catalog/subcategories"
              element={<SubcategoriesManagement />}
            />
            <Route path="catalog/price-hints" element={<PriceHintsManagement />} />
            <Route path="settings" element={<PlatformSettings />} />
            <Route path="settings/audit" element={<AuditLog />} />
            <Route path="analytics" element={<PlatformAnalytics />} />
            <Route path="system/webhooks" element={<WebhookInbox />} />
            <Route path="system/jobs" element={<JobsManagement />} />
            <Route path="content/notifications" element={<NotificationsManagement />} />
            <Route path="content/reviews" element={<ReviewsManagement />} />
          </Route>
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  </AppProviders>
);

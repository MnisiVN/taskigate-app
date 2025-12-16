import { useState } from "react";
import { Bell, Search, Mic, PlusCircle, Briefcase, Wallet, Star, ShieldCheck, Gift, Stars, Shield, IdCard, ChevronRight, Plus, MapPin, Clock, Heart, Repeat, Sparkles, BarChart3, Phone, FileText, CreditCard, X, Award, Quote, AlertCircle, CheckCircle, User, AlertTriangle, MessageSquare, ClipboardCheck, AlertOctagon, Play, Circle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { BottomNav } from "@/components/BottomNav";
import { BannerCarousel } from "@/components/BannerCarousel";
import { useServiceCategories } from "@/hooks/useServiceCategories";
import { useMyTasks } from "@/hooks/useTasks";
import { useTradeSafeBalance } from "@/hooks/useTradeSafeBalance";
import { useAuth } from "@/contexts/AuthContext";
import { useNotifications } from "@/hooks/useNotifications";
import { Skeleton } from "@/components/ui/skeleton";
import { LazyImage } from "@/components/ui/lazy-image";
import { getCategoryIcon } from "@/lib/iconMapping";
import { getCategoryImage } from "@/lib/categoryImages";
import { useMyCompletedTasks, useWhatOthersCompleted } from "@/hooks/useRecentlyCompletedTasks";
import { useFavoriteTaskers } from "@/hooks/useFavoriteTaskers";
import { useSeasonalSuggestions, type SeasonalSuggestion } from "@/hooks/useSeasonalSuggestions";
import { useMonthlyStats } from "@/hooks/useMonthlyStats";
import { useTradeSafeMonthlySpending } from "@/hooks/useTradeSafeMonthlySpending";
import { useDraftTasks } from "@/hooks/useDraftTasks";
import { useTopRatedInArea } from "@/hooks/useTopRatedInArea";
import { useSuccessStories } from "@/hooks/useSuccessStories";
import { usePendingReviews } from "@/hooks/usePendingReviews";
import { usePersonalizedCategories } from "@/hooks/usePersonalizedCategories";
import { useTaskTemplates } from "@/hooks/useTaskTemplates";
import { usePendingClientActions } from "@/hooks/usePendingClientActions";
import { useProfileCompletion } from "@/hooks/useProfileCompletion";
import { usePrefetchTaskDetails } from "@/hooks/usePrefetchTaskDetails";
import { BookAgainSheet } from "@/components/BookAgainSheet";
import { formatDistanceToNow, format } from "date-fns";
import { formatTaskBudget } from "@/lib/utils";

const ClientHome = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { data: dbCategories, isLoading: categoriesLoading } = useServiceCategories();
  const { tasks, loading: tasksLoading } = useMyTasks();
  const { balance: tradeSafeBalance, loading: balanceLoading } = useTradeSafeBalance();
  const { unreadCount } = useNotifications();
  const { prefetchOnHover } = usePrefetchTaskDetails();

  // Hooks for sections
  const { data: myCompleted, isLoading: myCompletedLoading } = useMyCompletedTasks(user?.id, 5);
  const { data: othersCompleted, isLoading: othersLoading } = useWhatOthersCompleted(5);
  const { data: favoriteTaskers, isLoading: favoritesLoading } = useFavoriteTaskers(user?.id, 5);
  const { season, suggestions: seasonalSuggestions } = useSeasonalSuggestions();
  const { data: monthlyStats, isLoading: statsLoading } = useMonthlyStats(user?.id);
  const { data: monthlySpending, isLoading: spendingLoading } = useTradeSafeMonthlySpending(user?.id);
  const { drafts, deleteDraft, hasDrafts } = useDraftTasks();
  const { data: topRatedTaskers, isLoading: topRatedLoading } = useTopRatedInArea(profile?.location, 5);
  const { data: successStories, isLoading: storiesLoading } = useSuccessStories(4);
  const { data: pendingReviews, isLoading: pendingReviewsLoading } = usePendingReviews(user?.id, 3);
  const { data: pendingActions, isLoading: pendingActionsLoading } = usePendingClientActions(user?.id);
  const { data: personalizedCategories, isLoading: personalizedLoading } = usePersonalizedCategories(user?.id, 6);
  const { data: templates } = useTaskTemplates();
  const { completion: profileCompletion, loading: profileCompletionLoading } = useProfileCompletion(user?.id);

  // Book Again sheet state
  const [bookAgainTask, setBookAgainTask] = useState<any>(null);
  const [bookAgainOpen, setBookAgainOpen] = useState(false);

  const handleBookAgainClick = (task: any) => {
    setBookAgainTask(task);
    setBookAgainOpen(true);
  };

  const handleRebookSameTasker = () => {
    if (!bookAgainTask) return;
    setBookAgainOpen(false);
    navigate('/post-task', {
      state: {
        rebookFromTaskId: bookAgainTask.id,
        rebookTitle: bookAgainTask.title,
        rebookDescription: bookAgainTask.description,
        rebookCategorySlug: bookAgainTask.category_slug,
        rebookLocation: bookAgainTask.location,
        rebookBudget: bookAgainTask.budget,
        preferredTaskerId: bookAgainTask.tasker?.id,
        preferredTaskerName: bookAgainTask.tasker?.first_name
      }
    });
  };

  const handlePostSimilarTask = () => {
    if (!bookAgainTask) return;
    setBookAgainOpen(false);
    navigate('/post-task', {
      state: {
        rebookFromTaskId: bookAgainTask.id,
        rebookTitle: bookAgainTask.title,
        rebookDescription: bookAgainTask.description,
        rebookCategorySlug: bookAgainTask.category_slug,
        rebookLocation: bookAgainTask.location,
        rebookBudget: bookAgainTask.budget
      }
    });
  };

  // Handler for seasonal suggestion clicks - routes to template flow
  const handleSeasonalSuggestionClick = (suggestion: SeasonalSuggestion) => {
    const matchingTemplate = templates?.find(t => t.subcategory_slug === suggestion.subcategory_slug);
    if (matchingTemplate) {
      const categoryName = matchingTemplate.service_subcategories?.service_categories?.name || '';
      navigate('/post-task', {
        state: {
          templateTitle: matchingTemplate.title,
          templateCategory: categoryName,
          templateSubcategorySlug: matchingTemplate.subcategory_slug,
          templateDescription: matchingTemplate.description,
          templateMinBudget: matchingTemplate.min_budget.toString(),
          templateMaxBudget: matchingTemplate.max_budget.toString()
        }
      });
    } else {
      navigate('/post-task', {
        state: {
          templateTitle: suggestion.title,
          templateCategory: '',
          templateSubcategorySlug: suggestion.subcategory_slug,
          templateDescription: suggestion.description,
          templateMinBudget: '',
          templateMaxBudget: ''
        }
      });
    }
  };

  // Check profile completeness for clients
  const clientItems = profileCompletion?.items.filter(item => 
    item.label.includes('Basic info') || item.label.includes('Profile picture') || item.label.includes('Bio')
  ) || [];
  const clientIncompleteItems = clientItems.filter(item => !item.completed);
  const clientPercentage = clientItems.length > 0 ? Math.round(clientItems.filter(i => i.completed).length / clientItems.length * 100) : 100;
  const showCompleteProfile = user && profileCompletion && clientPercentage < 100;

  const seasonLabels: Record<string, string> = {
    summer: "☀️ Summer",
    autumn: "🍂 Autumn",
    winter: "❄️ Winter",
    spring: "🌸 Spring"
  };

  // Filter active tasks
  const activeTasks = tasks.filter(t => ['in_progress', 'awaiting_review', 'assigned', 'funded'].includes(t.status)).slice(0, 3);

  const quickActions = [
    { icon: PlusCircle, label: "Post a Task", description: "Get help in minutes", iconBg: "bg-primary/10", iconColor: "text-primary" },
    { icon: Briefcase, label: "My Tasks", description: "Track your jobs", iconBg: "bg-blue-500/10", iconColor: "text-blue-500" },
    { icon: Wallet, label: "Payments", description: "Manage funds safely", iconBg: "bg-success/10", iconColor: "text-success" },
    { icon: Star, label: "My Reviews", description: "Rate your taskers", iconBg: "bg-warning/10", iconColor: "text-warning" }
  ];

  const promos = [
    { icon: Shield, text: "TradeSafe Escrow", subtitle: "Safe. Simple. Secure payments.", iconBg: "bg-primary/10", iconColor: "text-primary" },
    { icon: Gift, text: "Refer Friends", subtitle: "Earn R50 credits instantly!", iconBg: "bg-warning/10", iconColor: "text-warning" }
  ];

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR', minimumFractionDigits: 2 }).format(amount);
  };

  // Sidebar Content Component (for desktop right column)
  const SidebarContent = () => (
    <div className="space-y-4">
      {/* Wallet Balance Card */}
      {user && (
        <button onClick={() => navigate('/payments')} className="w-full border border-border rounded-xl bg-gradient-to-r from-primary/5 to-success/5 p-4 flex items-center justify-between hover:shadow-md active:scale-[0.99] transition-all">
          <div className="flex flex-col text-left">
            <span className="text-[11px] text-muted-foreground">Available Balance</span>
            <span className="text-xl font-bold text-foreground">
              {balanceLoading ? "..." : formatCurrency(tradeSafeBalance || 0)}
            </span>
          </div>
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
            <Wallet className="w-6 h-6 text-primary" />
          </div>
        </button>
      )}

      {/* Quick Actions - 2x2 Grid */}
      <div>
        <h3 className="text-sm font-semibold text-foreground mb-2">Quick Actions</h3>
        <div className="grid grid-cols-2 gap-2">
          {quickActions.map(action => (
            <button
              key={action.label}
              onClick={() => {
                if (action.label === "Post a Task") navigate("/post-task-options");
                else if (action.label === "My Tasks") navigate("/my-tasks");
                else if (action.label === "Payments") navigate("/payments");
                else if (action.label === "My Reviews") navigate("/reviews");
              }}
              className="border border-border rounded-xl bg-card p-3 flex flex-col items-center gap-2 min-h-[80px] hover:shadow-md active:scale-95 transition-all"
            >
              <div className={`w-9 h-9 rounded-full ${action.iconBg} flex items-center justify-center flex-shrink-0`}>
                <action.icon className={`w-4 h-4 ${action.iconColor}`} />
              </div>
              <div className="text-[11px] font-semibold text-foreground text-center">{action.label}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Complete Your Profile */}
      {showCompleteProfile && (
        <div className="border border-blue-500/30 rounded-xl bg-blue-500/10 p-3">
          <div className="flex items-center gap-2 mb-2">
            <ShieldCheck className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-foreground">Complete Profile</h3>
            <span className="ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-blue-500 text-white">
              {clientPercentage}%
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            {clientIncompleteItems.slice(0, 3).map(item => (
              <button key={item.label} onClick={() => navigate('/profile-page')} className="flex items-center gap-2 p-2 rounded-lg bg-background hover:bg-muted transition-colors text-left">
                <Circle className="w-3 h-3 text-blue-600" />
                <span className="text-xs text-foreground flex-1">{item.label}</span>
                <ChevronRight className="w-3 h-3 text-muted-foreground" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Attention Required */}
      {(pendingActionsLoading || (pendingActions && pendingActions.total > 0)) && (
        <div>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-5 h-5 rounded-full bg-destructive/10 flex items-center justify-center">
              <AlertTriangle className="w-3 h-3 text-destructive" />
            </div>
            <h3 className="text-sm font-bold text-foreground">Attention Required</h3>
            {pendingActions && pendingActions.total > 0 && (
              <span className="ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-destructive text-destructive-foreground">
                {pendingActions.total}
              </span>
            )}
          </div>
          {pendingActionsLoading ? (
            <Skeleton className="h-16 rounded-xl" />
          ) : pendingActions && pendingActions.total > 0 ? (
            <div className="flex flex-col gap-1.5">
              {pendingActions.awaitingPayment > 0 && (
                <button onClick={() => navigate('/my-tasks?filter=assigned')} className="border border-amber-500/30 rounded-lg bg-amber-500/10 p-2 flex items-center gap-2 active:scale-[0.98] transition-transform">
                  <CreditCard className="w-4 h-4 text-amber-600" />
                  <span className="text-xs text-foreground flex-1 text-left">{pendingActions.awaitingPayment} awaiting payment</span>
                </button>
              )}
              {pendingActions.pendingBids > 0 && (
                <button onClick={() => navigate('/my-tasks?filter=open')} className="border border-blue-500/30 rounded-lg bg-blue-500/10 p-2 flex items-center gap-2 active:scale-[0.98] transition-transform">
                  <ClipboardCheck className="w-4 h-4 text-blue-600" />
                  <span className="text-xs text-foreground flex-1 text-left">{pendingActions.pendingBids} bids to review</span>
                </button>
              )}
              {pendingActions.awaitingReview > 0 && (
                <button onClick={() => navigate('/my-tasks?filter=awaiting_review')} className="border border-emerald-500/30 rounded-lg bg-emerald-500/10 p-2 flex items-center gap-2 active:scale-[0.98] transition-transform">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  <span className="text-xs text-foreground flex-1 text-left">{pendingActions.awaitingReview} to approve</span>
                </button>
              )}
              {pendingActions.unreadMessages > 0 && (
                <button onClick={() => navigate('/messages?filter=unread')} className="border border-primary/30 rounded-lg bg-primary/10 p-2 flex items-center gap-2 active:scale-[0.98] transition-transform">
                  <MessageSquare className="w-4 h-4 text-primary" />
                  <span className="text-xs text-foreground flex-1 text-left">{pendingActions.unreadMessages} unread messages</span>
                </button>
              )}
            </div>
          ) : null}
        </div>
      )}

      {/* Month at a Glance - Compact */}
      {user && (
        <div>
          <div className="flex items-center gap-2 mb-2">
            <BarChart3 className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">{format(new Date(), 'MMMM')} Stats</h3>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="border border-border rounded-lg bg-card p-2 text-center">
              <div className="text-lg font-bold text-foreground">
                {spendingLoading ? '...' : `R${monthlySpending?.thisMonth || 0}`}
              </div>
              <div className="text-[10px] text-muted-foreground">Spent</div>
            </div>
            <div className="border border-border rounded-lg bg-card p-2 text-center">
              <div className="text-lg font-bold text-foreground">{monthlyStats?.tasksCompleted || 0}</div>
              <div className="text-[10px] text-muted-foreground">Tasks Done</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col lg:pl-64">
      {/* Header - Full Width */}
      <div className="bg-primary-solid px-3 md:px-6 lg:px-8 pb-2.5 lg:rounded-none rounded-b-xl border-b border-border">
        <div className="max-w-[100vw] sm:max-w-xl md:max-w-3xl lg:max-w-none mx-auto w-full">
          <div className="flex items-center justify-between mb-2.5 pt-3">
            <div className="flex items-center gap-2.5">
              <button onClick={() => navigate('/profile')} className="w-9 h-9 rounded-full overflow-hidden border border-border bg-muted flex items-center justify-center">
                {profile?.avatar_url ? <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover" /> : <User className="w-5 h-5 text-muted-foreground" />}
              </button>
              <div className="flex flex-col leading-tight">
                <div className="text-[15px] font-semibold text-primary-foreground">Hi {profile?.first_name || 'there'} 👋</div>
                <div className="text-xs text-primary-foreground/90">Find skilled taskers near you.</div>
              </div>
            </div>
            <button onClick={() => navigate('/notifications')} className="relative min-w-[44px] min-h-[44px] flex items-center justify-center active:scale-95 transition-transform">
              <Bell className="w-[22px] h-[22px] text-primary-foreground" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 min-w-[14px] h-[14px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center border border-border">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>
          </div>
          
          {/* Search Bar */}
          <button onClick={() => navigate('/discover', { state: { focusSearch: true } })} className="w-full flex items-center gap-2 bg-card border border-border rounded-full px-3 py-2.5 min-h-[44px] active:bg-muted transition-colors">
            <Search className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
            <span className="text-[13px] text-muted-foreground flex-1 text-left">Search for electricians, cleaners, or more…</span>
            <Mic className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
          </button>
        </div>
      </div>

      {/* Content Area - 2 Column Layout on Desktop */}
      <div className="flex-1 overflow-y-auto overscroll-contain pb-28">
        <div className="w-full">
          {/* Banner Carousel - Full Width Spanning Both Columns */}
          <div className="px-3 lg:px-8 pt-2.5 pb-3">
            <BannerCarousel />
          </div>

          {/* Two Column Layout */}
          <div className="lg:flex lg:gap-6 lg:px-8">
            {/* Main Content Column */}
            <div className="flex-1 lg:min-w-0">

              {/* Mobile-only: Wallet Balance */}
              <div className="lg:hidden px-3 md:px-6 pb-3">
                {user && (
                  <button onClick={() => navigate('/payments')} className="w-full border border-border rounded-xl bg-gradient-to-r from-primary/5 to-success/5 p-4 flex items-center justify-between hover:shadow-md active:scale-[0.99] transition-all">
                    <div className="flex flex-col text-left">
                      <span className="text-[11px] text-muted-foreground">Available Balance</span>
                      <span className="text-xl font-bold text-foreground">
                        {balanceLoading ? "..." : formatCurrency(tradeSafeBalance || 0)}
                      </span>
                    </div>
                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                      <Wallet className="w-6 h-6 text-primary" />
                    </div>
                  </button>
                )}
              </div>

              {/* Mobile-only: Quick Actions */}
              <div className="lg:hidden px-3 md:px-6 pb-3">
                <h2 className="text-[15px] font-semibold text-foreground mb-2.5">Quick Actions</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3">
                  {quickActions.map(action => (
                    <button
                      key={action.label}
                      onClick={() => {
                        if (action.label === "Post a Task") navigate("/post-task-options");
                        else if (action.label === "My Tasks") navigate("/my-tasks");
                        else if (action.label === "Payments") navigate("/payments");
                        else if (action.label === "My Reviews") navigate("/reviews");
                      }}
                      className="border border-border rounded-xl bg-card p-3 flex items-center gap-3 min-h-[76px] hover:shadow-md active:scale-95 transition-all"
                    >
                      <div className={`w-10 h-10 rounded-full ${action.iconBg} flex items-center justify-center flex-shrink-0`}>
                        <action.icon className={`w-5 h-5 ${action.iconColor}`} />
                      </div>
                      <div className="flex flex-col text-left">
                        <div className="text-[13px] font-semibold text-foreground">{action.label}</div>
                        <div className="text-[11px] text-muted-foreground">{action.description}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Mobile-only: Complete Your Profile */}
              {showCompleteProfile && (
                <div className="lg:hidden px-3 md:px-6 pb-3 border-t border-border pt-3">
                  <div className="border border-blue-500/30 rounded-xl bg-blue-500/10 p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <ShieldCheck className="w-5 h-5 text-blue-600" />
                      <h2 className="text-[15px] font-bold text-foreground">Complete Your Profile</h2>
                      <span className="ml-auto text-xs font-bold px-2 py-0.5 rounded-full bg-blue-500 text-white">
                        {clientPercentage}%
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mb-3">Complete your profile to build trust with taskers.</p>
                    <div className="flex flex-col gap-2">
                      {clientIncompleteItems.map(item => (
                        <button key={item.label} onClick={() => navigate('/profile-page')} className="flex items-center gap-3 p-3 rounded-xl bg-background hover:bg-muted transition-colors">
                          <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
                            <Circle className="w-4 h-4 text-blue-600" />
                          </div>
                          <span className="text-sm font-medium text-foreground flex-1 text-left">{item.label}</span>
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Mobile-only: Attention Required */}
              {(pendingActionsLoading || (pendingActions && pendingActions.total > 0)) && (
                <div className="lg:hidden px-3 md:px-6 pb-3 border-t border-border pt-3">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-6 h-6 rounded-full bg-destructive/10 flex items-center justify-center">
                      <AlertTriangle className="w-3.5 h-3.5 text-destructive" />
                    </div>
                    <h2 className="text-[15px] font-bold text-foreground">Attention Required</h2>
                    {pendingActions && pendingActions.total > 0 && (
                      <span className="ml-auto text-xs font-bold px-2 py-0.5 rounded-full bg-destructive text-destructive-foreground">
                        {pendingActions.total}
                      </span>
                    )}
                  </div>
                  {pendingActionsLoading ? <Skeleton className="h-20 rounded-xl" /> : pendingActions && pendingActions.total > 0 ? (
                    <div className="flex flex-col gap-2">
                      {pendingActions.awaitingPayment > 0 && (
                        <button onClick={() => navigate('/my-tasks?filter=assigned')} className="border border-amber-500/30 rounded-xl bg-amber-500/10 p-3 flex items-center gap-3 active:scale-[0.98] transition-transform">
                          <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center">
                            <CreditCard className="w-5 h-5 text-amber-600" />
                          </div>
                          <div className="flex-1 text-left">
                            <div className="text-sm font-semibold text-foreground">Awaiting Payment</div>
                            <div className="text-xs text-muted-foreground">{pendingActions.awaitingPayment} task{pendingActions.awaitingPayment !== 1 ? 's' : ''} need escrow deposit</div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        </button>
                      )}
                      {pendingActions.pendingBids > 0 && (
                        <button onClick={() => navigate('/my-tasks?filter=open')} className="border border-blue-500/30 rounded-xl bg-blue-500/10 p-3 flex items-center gap-3 active:scale-[0.98] transition-transform">
                          <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
                            <ClipboardCheck className="w-5 h-5 text-blue-600" />
                          </div>
                          <div className="flex-1 text-left">
                            <div className="text-sm font-semibold text-foreground">Review Bids</div>
                            <div className="text-xs text-muted-foreground">{pendingActions.pendingBids} bid{pendingActions.pendingBids !== 1 ? 's' : ''} waiting for your decision</div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        </button>
                      )}
                      {pendingActions.awaitingReview > 0 && (
                        <button onClick={() => navigate('/my-tasks?filter=awaiting_review')} className="border border-emerald-500/30 rounded-xl bg-emerald-500/10 p-3 flex items-center gap-3 active:scale-[0.98] transition-transform">
                          <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center">
                            <CheckCircle className="w-5 h-5 text-emerald-600" />
                          </div>
                          <div className="flex-1 text-left">
                            <div className="text-sm font-semibold text-foreground">Approve Completion</div>
                            <div className="text-xs text-muted-foreground">{pendingActions.awaitingReview} task{pendingActions.awaitingReview !== 1 ? 's' : ''} ready for approval</div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        </button>
                      )}
                      {pendingActions.pendingReviews > 0 && (
                        <button onClick={() => navigate('/reviews')} className="border border-violet-500/30 rounded-xl bg-violet-500/10 p-3 flex items-center gap-3 active:scale-[0.98] transition-transform">
                          <div className="w-10 h-10 rounded-full bg-violet-500/20 flex items-center justify-center">
                            <Star className="w-5 h-5 text-violet-600" />
                          </div>
                          <div className="flex-1 text-left">
                            <div className="text-sm font-semibold text-foreground">Leave Reviews</div>
                            <div className="text-xs text-muted-foreground">{pendingActions.pendingReviews} tasker{pendingActions.pendingReviews !== 1 ? 's' : ''} to rate</div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        </button>
                      )}
                      {pendingActions.disputed > 0 && (
                        <button onClick={() => navigate('/my-tasks?filter=disputed')} className="border border-red-500/30 rounded-xl bg-red-500/10 p-3 flex items-center gap-3 active:scale-[0.98] transition-transform">
                          <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
                            <AlertOctagon className="w-5 h-5 text-red-600" />
                          </div>
                          <div className="flex-1 text-left">
                            <div className="text-sm font-semibold text-foreground">Disputed Tasks</div>
                            <div className="text-xs text-muted-foreground">{pendingActions.disputed} task{pendingActions.disputed !== 1 ? 's' : ''} under dispute</div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        </button>
                      )}
                      {pendingActions.unreadMessages > 0 && (
                        <button onClick={() => navigate('/messages?filter=unread')} className="border border-primary/30 rounded-xl bg-primary/10 p-3 flex items-center gap-3 active:scale-[0.98] transition-transform">
                          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                            <MessageSquare className="w-5 h-5 text-primary" />
                          </div>
                          <div className="flex-1 text-left">
                            <div className="text-sm font-semibold text-foreground">Unread Messages</div>
                            <div className="text-xs text-muted-foreground">{pendingActions.unreadMessages} message{pendingActions.unreadMessages !== 1 ? 's' : ''} to read</div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        </button>
                      )}
                    </div>
                  ) : null}
                </div>
              )}

              {/* Draft Tasks */}
              {hasDrafts && (
                <div className="px-3 lg:px-0 md:px-6 pb-3 border-t border-border pt-3">
                  <div className="flex items-center justify-between mb-2.5">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-violet-500" />
                      <h2 className="text-[15px] font-semibold text-foreground">Draft Tasks</h2>
                    </div>
                    <span className="text-[11px] text-muted-foreground">{drafts.length} draft{drafts.length !== 1 ? 's' : ''}</span>
                  </div>
                  <div className="flex gap-2 overflow-x-auto scrollbar-hide lg:grid lg:grid-cols-2 lg:overflow-visible">
                    {drafts.slice(0, 5).map(draft => (
                      <div key={draft.id} className="min-w-[200px] lg:min-w-0 border border-border rounded-xl bg-card p-3 flex flex-col gap-2 relative">
                        <button onClick={() => deleteDraft(draft.id)} className="absolute top-2 right-2 w-5 h-5 rounded-full bg-muted hover:bg-destructive/10 flex items-center justify-center">
                          <X className="w-3 h-3 text-muted-foreground hover:text-destructive" />
                        </button>
                        <div className="text-[13px] font-semibold text-foreground line-clamp-2 pr-6">{draft.title || 'Untitled Task'}</div>
                        {draft.budget && <div className="text-xs text-success font-semibold">R{draft.budget}</div>}
                        <div className="flex items-center justify-between mt-auto">
                          <span className="text-[10px] text-muted-foreground">
                            {formatDistanceToNow(new Date(draft.updated_at), { addSuffix: true })}
                          </span>
                          <button onClick={() => navigate('/post-task', { state: { draft } })} className="text-[11px] text-primary font-semibold">
                            Continue →
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Your Active Tasks */}
              <div className="px-3 lg:px-0 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] md:text-base font-semibold text-foreground">Your Active Tasks</h2>
                  <button onClick={() => navigate('/my-tasks', { state: { activeTab: 'active' } })} className="text-xs text-primary font-semibold lg:hidden">View All →</button>
                </div>
                {tasksLoading ? (
                  <div className="flex gap-2 lg:grid lg:grid-cols-2">
                    <Skeleton className="min-w-[260px] lg:min-w-0 h-[220px] rounded-xl" />
                    <Skeleton className="min-w-[260px] lg:min-w-0 h-[220px] rounded-xl" />
                  </div>
                ) : activeTasks.length > 0 ? (
                  <div className="flex gap-2 overflow-x-auto scrollbar-hide lg:grid lg:grid-cols-2 lg:overflow-visible">
                    {activeTasks.map(task => (
                      <button key={task.id} onClick={() => navigate(`/task/${task.id}`)} {...prefetchOnHover(task.id)} className="min-w-[260px] lg:min-w-0 border border-foreground/20 rounded-xl bg-card flex flex-col active:scale-[0.98] transition-transform text-left overflow-hidden">
                        <div className="w-full h-[100px] border-b border-border relative">
                          <LazyImage src={task.attachments?.[0] || getCategoryImage(task.category_slug)} alt={task.title} containerClassName="w-full h-full" className="w-full h-full object-cover" />
                          <div className="absolute top-2 left-2 text-[10px] font-bold px-2 py-1 rounded-full bg-foreground text-background capitalize flex items-center gap-1 shadow-md">
                            <Repeat className="w-3 h-3" />
                            {task.status.replace(/_/g, ' ')}
                          </div>
                        </div>
                        <div className="p-2 flex flex-col gap-2">
                          <div className="text-[13px] font-semibold text-foreground line-clamp-2">{task.title}</div>
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <MapPin className="w-3 h-3" />
                            <span>{task.location || 'Remote'}</span>
                          </div>
                          <div className="flex gap-1.5 flex-wrap">
                            <div className="text-[11px] font-semibold border border-border px-2 py-1 rounded-full bg-success text-success-foreground">
                              {formatTaskBudget(
                                {
                                  budget: task.budget,
                                  budget_type: task.budget_type,
                                  min_budget: task.min_budget,
                                  max_budget: task.max_budget,
                                  hourly_rate: task.hourly_rate,
                                  estimated_hours: task.estimated_hours,
                                },
                                task.accepted_bid?.amount ?? null,
                              )}
                            </div>
                            {task.bid_count > 0 && (
                              <div className="text-[11px] font-semibold border border-border px-2 py-1 rounded-full text-muted-foreground bg-input">
                                {task.bid_count} bids
                              </div>
                            )}
                          </div>
                          <div className="flex items-center justify-between mt-1">
                            <div className="text-xs text-muted-foreground flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatDistanceToNow(new Date(task.created_at), { addSuffix: true })}
                            </div>
                            <div className="text-xs font-semibold text-secondary-foreground">View Task →</div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="text-sm text-muted-foreground text-center py-4">No active tasks</div>
                )}
              </div>

              {/* Book Again */}
              {user && (myCompletedLoading || (myCompleted && myCompleted.length > 0)) && (
                <div className="px-3 lg:px-0 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Repeat className="w-4 h-4 text-blue-500" />
                      <h2 className="text-[15px] md:text-base font-bold text-foreground">Book Again</h2>
                    </div>
                    <button onClick={() => navigate('/my-tasks?status=completed')} className="text-xs text-primary font-semibold lg:hidden">View All</button>
                  </div>
                  <div className="flex gap-2 overflow-x-auto scrollbar-hide lg:grid lg:grid-cols-2 lg:overflow-visible">
                    {myCompletedLoading ? (
                      Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="min-w-[220px] lg:min-w-0 h-[100px] rounded-xl" />)
                    ) : (
                      myCompleted?.map((task: any) => (
                        <button key={task.id} onClick={() => handleBookAgainClick(task)} className="min-w-[220px] lg:min-w-0 border border-border rounded-xl bg-card p-3 flex flex-col gap-2 text-left hover:shadow-md active:scale-[0.98] transition-all">
                          <div className="text-[13px] font-semibold text-foreground line-clamp-2">{task.title}</div>
                          {task.tasker && (
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full overflow-hidden border border-border bg-muted">
                                {task.tasker.avatar_url ? (
                                  <img src={task.tasker.avatar_url} alt="" className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-[10px] font-semibold text-muted-foreground">
                                    {task.tasker.first_name?.charAt(0) || "?"}
                                  </div>
                                )}
                              </div>
                              <span className="text-xs text-muted-foreground">by {task.tasker.first_name}</span>
                            </div>
                          )}
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-success">
                              {formatTaskBudget(
                                {
                                  budget: task.budget,
                                  budget_type: task.budget_type,
                                  min_budget: task.min_budget,
                                  max_budget: task.max_budget,
                                  hourly_rate: task.hourly_rate,
                                  estimated_hours: task.estimated_hours,
                                },
                                (task as any).accepted_bid_amount ?? (task as any).bids?.amount ?? null,
                              )}
                            </span>
                            <span className="text-[11px] text-primary font-semibold">Book again →</span>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Suggested Categories - Personalized */}
              <div className="px-3 lg:px-0 md:px-6 pb-2 border-t border-border pt-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-primary" />
                    <h2 className="text-[15px] md:text-base font-bold text-foreground">Suggested For You</h2>
                  </div>
                  <button onClick={() => navigate('/categories')} className="text-xs text-primary font-semibold">View all</button>
                </div>
              </div>
              <div className="px-3 lg:px-0 md:px-6 pb-3 grid grid-cols-3 md:grid-cols-6 lg:grid-cols-4 gap-2 md:gap-3">
                {personalizedLoading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-[100px] border border-border rounded-xl bg-card flex flex-col items-center justify-center gap-2 p-2">
                      <Skeleton className="w-10 h-10 rounded-full" />
                      <Skeleton className="h-3 w-16" />
                    </div>
                  ))
                ) : personalizedCategories && personalizedCategories.length > 0 ? (
                  personalizedCategories.map((cat, idx) => {
                    const Icon = getCategoryIcon(cat.icon);
                    const categoryColors = [
                      { bg: "bg-primary/10", color: "text-primary" },
                      { bg: "bg-amber-500/10", color: "text-amber-600" },
                      { bg: "bg-emerald-500/10", color: "text-emerald-600" },
                      { bg: "bg-blue-500/10", color: "text-blue-600" },
                      { bg: "bg-rose-500/10", color: "text-rose-600" },
                      { bg: "bg-violet-500/10", color: "text-violet-600" }
                    ];
                    const colorStyle = categoryColors[idx % categoryColors.length];
                    return (
                      <button
                        key={cat.id}
                        onClick={() => navigate('/post-task', { state: { preSelectedCategoryId: cat.id, preSelectedCategoryName: cat.name } })}
                        className="h-[92px] border border-border rounded-xl bg-card hover:shadow-md active:scale-[0.98] transition-all flex flex-col items-center justify-center gap-2 p-2 relative"
                      >
                        {cat.reason === 'frequent' && (
                          <div className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                            <Heart className="w-2.5 h-2.5 text-primary-foreground fill-primary-foreground" />
                          </div>
                        )}
                        {cat.reason === 'recent' && (
                          <div className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-amber-500 flex items-center justify-center">
                            <Clock className="w-2.5 h-2.5 text-white" />
                          </div>
                        )}
                        <div className={`w-8 h-8 rounded-full ${colorStyle.bg} flex items-center justify-center flex-shrink-0`}>
                          <Icon className={`w-4 h-4 ${colorStyle.color}`} />
                        </div>
                        <div className="text-[9px] font-medium text-foreground text-center leading-tight line-clamp-2 px-0.5">{cat.name}</div>
                      </button>
                    );
                  })
                ) : (
                  <div className="col-span-3 text-center py-4 text-muted-foreground text-sm">
                    No categories available
                  </div>
                )}
              </div>

              {/* Your Go-To Taskers */}
              {user && (favoritesLoading || (favoriteTaskers && favoriteTaskers.length > 0)) && (
                <div className="px-3 lg:px-0 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Heart className="w-4 h-4 text-rose-500" />
                      <h2 className="text-[15px] md:text-base font-bold text-foreground">Your Go-To Taskers</h2>
                    </div>
                  </div>
                  <div className="flex gap-2 overflow-x-auto scrollbar-hide lg:grid lg:grid-cols-4 lg:overflow-visible">
                    {favoritesLoading ? (
                      Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="min-w-[130px] lg:min-w-0 border border-border rounded-xl bg-card p-3 flex flex-col items-center gap-2">
                          <Skeleton className="w-14 h-14 rounded-full" />
                          <Skeleton className="h-3 w-16" />
                        </div>
                      ))
                    ) : (
                      favoriteTaskers?.map(tasker => (
                        <button key={tasker.id} onClick={() => navigate(`/taskers/${tasker.id}`)} className="min-w-[130px] lg:min-w-0 border border-border rounded-xl bg-card p-3 flex flex-col items-center gap-2 hover:shadow-md active:scale-[0.98] transition-all">
                          <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-rose-200 bg-muted">
                            {tasker.avatar_url ? (
                              <img src={tasker.avatar_url} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-lg font-semibold text-muted-foreground">
                                {tasker.first_name?.charAt(0) || "?"}
                              </div>
                            )}
                          </div>
                          <div className="text-[13px] font-semibold text-foreground text-center">{tasker.first_name} {tasker.last_name?.charAt(0)}.</div>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Star className="w-3 h-3 text-warning fill-warning" />
                            <span>{tasker.rating?.toFixed(1) || '5.0'}</span>
                            <span>• {tasker.tasks_completed} jobs</span>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Seasonal Suggestions Carousel */}
              <div className="px-3 lg:px-0 md:px-6 pb-3 flex flex-col gap-3 border-t border-border pt-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <h2 className="text-[15px] md:text-base font-bold text-foreground">{seasonLabels[season]} Suggestions</h2>
                  </div>
                </div>
                <div className="flex gap-3 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-1 lg:grid lg:grid-cols-3 lg:overflow-visible">
                  {seasonalSuggestions.map(suggestion => {
                    const Icon = getCategoryIcon(suggestion.icon);
                    return (
                      <button key={suggestion.subcategory_slug} onClick={() => handleSeasonalSuggestionClick(suggestion)} className="min-w-[180px] max-w-[180px] lg:min-w-0 lg:max-w-none md:min-w-[200px] md:max-w-[200px] border border-border rounded-2xl bg-card overflow-hidden hover:shadow-lg active:scale-[0.98] transition-all snap-start group">
                        <div className="relative h-24 w-full overflow-hidden">
                          {suggestion.image ? (
                            <img src={suggestion.image} alt={suggestion.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                          ) : (
                            <div className={`w-full h-full ${suggestion.color.split(" ")[0]} flex items-center justify-center`}>
                              <Icon className={`w-10 h-10 ${suggestion.color.split(" ")[1]} opacity-50`} />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
                        </div>
                        <div className="p-3 flex flex-col gap-1.5">
                          <div className="flex items-center gap-2">
                            <div className={`w-7 h-7 rounded-full ${suggestion.color.split(" ")[0]} flex items-center justify-center flex-shrink-0`}>
                              <Icon className={`w-3.5 h-3.5 ${suggestion.color.split(" ")[1]}`} />
                            </div>
                            <div className="text-[13px] font-semibold text-foreground text-left line-clamp-1">{suggestion.title}</div>
                          </div>
                          <div className="text-[11px] text-muted-foreground text-left line-clamp-2">{suggestion.description}</div>
                          <div className="flex items-center gap-1 text-[10px] text-primary font-medium mt-0.5">
                            <span>Book now</span>
                            <ChevronRight className="w-3 h-3" />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mobile-only: Your Month at a Glance */}
              {user && (
                <div className="lg:hidden px-3 md:px-6 pb-3 border-t border-border pt-3">
                  <div className="flex items-center gap-2 mb-2.5">
                    <BarChart3 className="w-4 h-4 text-primary" />
                    <h2 className="text-[15px] font-semibold text-foreground">Your {format(new Date(), 'MMMM')} at a Glance</h2>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {statsLoading ? (
                      Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[70px] rounded-xl" />)
                    ) : (
                      <>
                        <div className="border border-border rounded-xl bg-card p-3">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-success/10">
                              <Wallet className="w-4 h-4 text-success" />
                            </div>
                            <div className="text-xs font-medium text-muted-foreground">Total Spent</div>
                          </div>
                          <div className="text-2xl font-bold text-foreground text-center mt-1.5">
                            {spendingLoading ? '...' : `R${monthlySpending?.thisMonth || 0}`}
                          </div>
                        </div>
                        <div className="border border-border rounded-xl bg-card p-3">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-primary/10">
                              <CheckCircle className="w-4 h-4 text-primary" />
                            </div>
                            <div className="text-xs font-medium text-muted-foreground">Tasks Done</div>
                          </div>
                          <div className="text-2xl font-bold text-foreground text-center mt-1.5">{monthlyStats?.tasksCompleted || 0}</div>
                        </div>
                        <div className="border border-border rounded-xl bg-card p-3">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-amber-500/10">
                              <Star className="w-4 h-4 text-amber-500" />
                            </div>
                            <div className="text-xs font-medium text-muted-foreground">Avg Rating</div>
                          </div>
                          <div className="text-2xl font-bold text-foreground flex items-center justify-center gap-1 mt-1.5">
                            {monthlyStats?.avgRatingGiven || '—'}
                            {monthlyStats?.avgRatingGiven && <Star className="w-4 h-4 text-amber-500 fill-amber-500" />}
                          </div>
                        </div>
                        <div className="border border-border rounded-xl bg-card p-3">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-violet-500/10">
                              <Quote className="w-4 h-4 text-violet-500" />
                            </div>
                            <div className="text-xs font-medium text-muted-foreground">Reviews Given</div>
                          </div>
                          <div className="text-2xl font-bold text-foreground text-center mt-1.5">{monthlyStats?.reviewsCount || 0}</div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* What Others Are Getting Done */}
              {(othersLoading || (othersCompleted && othersCompleted.length > 0)) && (
                <div className="px-3 lg:px-0 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-success" />
                      <h2 className="text-[15px] md:text-base font-bold text-foreground">What Others Are Getting Done</h2>
                    </div>
                  </div>
                  <div className="flex gap-2 overflow-x-auto scrollbar-hide lg:grid lg:grid-cols-3 lg:overflow-visible">
                    {othersLoading ? (
                      Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="min-w-[200px] lg:min-w-0 border border-border rounded-xl bg-card p-3">
                          <Skeleton className="h-4 w-32 mb-2" />
                          <Skeleton className="h-3 w-24" />
                        </div>
                      ))
                    ) : (
                      othersCompleted?.map(task => (
                        <div key={task.id} className="min-w-[200px] lg:min-w-0 border border-border rounded-xl bg-card p-3 flex flex-col gap-2">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full overflow-hidden border border-border bg-muted">
                              {task.client.avatar_url ? (
                                <img src={task.client.avatar_url} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-xs font-semibold text-muted-foreground">
                                  {task.client.first_name?.charAt(0) || "?"}
                                </div>
                              )}
                            </div>
                            <span className="text-xs text-muted-foreground">{task.client.first_name} got</span>
                          </div>
                          <div className="text-[13px] font-semibold text-foreground line-clamp-2">{task.title}</div>
                          <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>R{task.budget.toLocaleString()}</span>
                            <span>{formatDistanceToNow(new Date(task.completed_at), { addSuffix: true })}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Top Rated in Your Area */}
              {(topRatedLoading || (topRatedTaskers && topRatedTaskers.length > 0)) && (
                <div className="px-3 lg:px-0 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Award className="w-4 h-4 text-amber-500" />
                      <h2 className="text-[15px] md:text-base font-bold text-foreground">Top Rated in Your Area</h2>
                    </div>
                  </div>
                  <div className="flex gap-2 overflow-x-auto scrollbar-hide lg:grid lg:grid-cols-4 lg:overflow-visible">
                    {topRatedLoading ? (
                      Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="min-w-[160px] lg:min-w-0 border border-border rounded-xl bg-card p-3 flex flex-col gap-2">
                          <Skeleton className="w-14 h-14 rounded-full mx-auto" />
                          <Skeleton className="h-4 w-20 mx-auto" />
                          <Skeleton className="h-3 w-24 mx-auto" />
                        </div>
                      ))
                    ) : (
                      topRatedTaskers?.map((tasker, idx) => {
                        const avatarColors = ["ring-amber-400", "ring-primary", "ring-emerald-400", "ring-blue-400", "ring-rose-400"];
                        return (
                          <button key={tasker.user_id} onClick={() => navigate(`/taskers/${tasker.user_id}`)} className="min-w-[160px] lg:min-w-0 border border-border rounded-xl bg-card p-3 flex flex-col items-center gap-2 hover:shadow-md active:scale-[0.98] transition-all">
                            <div className={`relative w-14 h-14 rounded-full ring-2 ${avatarColors[idx % avatarColors.length]} overflow-hidden`}>
                              <img src={tasker.avatar_url || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200"} alt={tasker.first_name || 'Tasker'} className="w-full h-full object-cover" />
                              {idx === 0 && (
                                <div className="absolute -top-1 -right-1 w-5 h-5 bg-amber-400 rounded-full flex items-center justify-center">
                                  <span className="text-[10px]">👑</span>
                                </div>
                              )}
                            </div>
                            <div className="text-[13px] font-semibold text-foreground text-center">
                              {tasker.first_name} {tasker.last_name?.charAt(0)}.
                            </div>
                            <div className="flex items-center gap-1 text-xs">
                              <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                              <span className="font-semibold text-foreground">{tasker.rating?.toFixed(1)}</span>
                              <span className="text-muted-foreground">({tasker.total_reviews})</span>
                            </div>
                            {tasker.location && (
                              <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                                <MapPin className="w-3 h-3" />
                                <span className="truncate max-w-[100px]">{tasker.location.split(',')[0]}</span>
                              </div>
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {/* Success Stories */}
              {(storiesLoading || (successStories && successStories.length > 0)) && (
                <div className="px-3 lg:px-0 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Quote className="w-4 h-4 text-violet-500" />
                      <h2 className="text-[15px] md:text-base font-bold text-foreground">Success Stories</h2>
                    </div>
                  </div>
                  <div className="flex gap-2 overflow-x-auto scrollbar-hide lg:grid lg:grid-cols-2 lg:overflow-visible">
                    {storiesLoading ? (
                      Array.from({ length: 2 }).map((_, i) => (
                        <div key={i} className="min-w-[280px] lg:min-w-0 border border-border rounded-xl bg-card p-3">
                          <Skeleton className="h-4 w-full mb-2" />
                          <Skeleton className="h-3 w-3/4 mb-3" />
                          <div className="flex items-center gap-2">
                            <Skeleton className="w-8 h-8 rounded-full" />
                            <Skeleton className="h-3 w-20" />
                          </div>
                        </div>
                      ))
                    ) : (
                      successStories?.map(story => (
                        <div key={story.id} className="min-w-[280px] lg:min-w-0 border border-border rounded-xl bg-card p-3 flex flex-col gap-2">
                          <div className="flex items-center gap-1 mb-1">
                            {Array.from({ length: story.rating }).map((_, i) => (
                              <Star key={i} className="w-3 h-3 text-amber-500 fill-amber-500" />
                            ))}
                          </div>
                          <p className="text-[12px] text-foreground line-clamp-3 italic">
                            "{story.comment}"
                          </p>
                          <div className="flex items-center justify-between mt-auto pt-2 border-t border-border">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full overflow-hidden border border-border">
                                <img src={story.client_avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100"} alt={story.client_first_name || 'Client'} className="w-full h-full object-cover" />
                              </div>
                              <div className="flex flex-col">
                                <span className="text-[11px] font-semibold text-foreground">{story.client_first_name || 'Client'}</span>
                                <span className="text-[10px] text-muted-foreground">{story.task_title}</span>
                              </div>
                            </div>
                            <div className="text-[10px] text-muted-foreground">
                              {formatDistanceToNow(new Date(story.created_at), { addSuffix: true })}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Promos */}
              <div className="px-3 lg:px-0 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
                {promos.map((promo, idx) => (
                  <button key={idx} className="border border-border rounded-xl bg-card p-3 flex items-center gap-3 min-h-[60px] active:scale-[0.98] transition-all hover:shadow-md">
                    <div className={`w-10 h-10 rounded-full ${promo.iconBg} flex items-center justify-center flex-shrink-0`}>
                      <promo.icon className={`w-5 h-5 ${promo.iconColor}`} />
                    </div>
                    <div className="flex flex-col flex-1 text-left">
                      <span className="text-[13px] font-semibold text-foreground">{promo.text}</span>
                      <span className="text-[11px] text-muted-foreground">{promo.subtitle}</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  </button>
                ))}
              </div>
            </div>

            {/* Desktop Sidebar - Right Column */}
            <div className="hidden lg:block lg:w-80 xl:w-96 lg:flex-shrink-0 lg:pt-4">
              <div className="lg:sticky lg:top-4 lg:self-start">
                <SidebarContent />
              </div>
            </div>
          </div>
        </div>
      </div>

      <BottomNav />

      {/* Book Again Sheet */}
      <BookAgainSheet open={bookAgainOpen} onOpenChange={setBookAgainOpen} task={bookAgainTask} onRebookSameTasker={handleRebookSameTasker} onPostSimilarTask={handlePostSimilarTask} />

      {/* Floating Action Button */}
      <button onClick={() => navigate('/post-task-options')} className="fixed right-4 bottom-[88px] w-12 h-12 rounded-full gradient-primary border border-border flex items-center justify-center shadow-lg active:scale-95 transition-transform z-40 lg:hidden">
        <Plus className="w-5 h-5 text-primary-foreground" />
      </button>
    </div>
  );
};

export default ClientHome;

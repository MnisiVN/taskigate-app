import { motion } from "framer-motion";
import { Bell, Search, DollarSign, Briefcase, TrendingUp, Star, Timer, Award, Target, CheckCircle, Plus, MapPin, Clock, ChevronRight, Sparkles, Users, User, Trophy, Mail, AlertTriangle, MessageCircle, Calendar, ShieldCheck, Play, AlertOctagon, Circle, RefreshCw, Quote, Ban, Wallet, Send, Heart } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { BottomNav } from "@/components/BottomNav";
import { useAuth } from "@/contexts/AuthContext";
import { useMyTasks } from "@/hooks/useTasks";
import { useTradeSafeBalance } from "@/hooks/useTradeSafeBalance";
import { useRecommendedTasks } from "@/hooks/useRecommendedTasks";
import { useNotifications } from "@/hooks/useNotifications";
import { useTradeSafeWeeklyEarnings } from "@/hooks/useTradeSafeWeeklyEarnings";
import { useTradeSafe90DayEarnings } from "@/hooks/useTradeSafe90DayEarnings";
import { useTaskerMetricsForTier } from "@/hooks/useTaskerMetricsForTier";
import { useServiceCategories } from "@/hooks/useServiceCategories";
import { useTopEarners } from "@/hooks/useTopEarners";
import { useInvitedTasks } from "@/hooks/useInvitedTasks";
import { useTaskerMonthlyStats } from "@/hooks/useTaskerMonthlyStats";
import { useRecentReviewsReceived } from "@/hooks/useRecentReviewsReceived";
import { usePendingTaskerActions } from "@/hooks/usePendingTaskerActions";
import { useProfileCompletion } from "@/hooks/useProfileCompletion";
import { useSuspensionStatus } from "@/hooks/useSuspensionStatus";
import { usePrefetchTaskDetails } from "@/hooks/usePrefetchTaskDetails";
import { useLiveRating } from "@/hooks/useLiveRating";
import { getTierProgress, calculateEffectiveTier, tierThresholds, type TierRequirements } from "@/lib/tierUtils";
import { usePendingBidsCount } from "@/hooks/usePendingBidsCount";
import { useWallet } from "@/hooks/useWallet";
import { useFavoriteTasks } from "@/hooks/useFavoriteTasks";
import { Skeleton } from "@/components/ui/skeleton";
import { TaskerHomeSkeleton } from "@/components/skeletons/HomePageSkeleton";
import { LazyImage } from "@/components/ui/lazy-image";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getCategoryImage } from "@/lib/categoryImages";
import { getCategoryIcon } from "@/lib/iconMapping";
import { formatTaskBudget, formatCurrency } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
const TaskerHome = () => {
  const {
    profile,
    user
  } = useAuth();
  const {
    tasks: myTasks,
    loading: myTasksLoading
  } = useMyTasks();
  const {
    balance: tradeSafeBalance,
    loading: tradeSafeLoading
  } = useTradeSafeBalance();
  const {
    wallet,
    loading: walletLoading,
    availableBalance,
    heldBalance,
    totalBalance
  } = useWallet();
  const {
    data: recommendedTasks,
    isLoading: recommendedLoading
  } = useRecommendedTasks(user?.id);
  const {
    unreadCount
  } = useNotifications();
  const {
    weeklyEarnings,
    earningsTrend,
    loading: weeklyEarningsLoading
  } = useTradeSafeWeeklyEarnings();
  const {
    data: earnings90Days = 0,
    isLoading: earnings90DaysLoading
  } = useTradeSafe90DayEarnings(user?.id);
  const {
    data: taskerMetrics,
    isLoading: metricsLoading
  } = useTaskerMetricsForTier(user?.id);
  const {
    data: dbCategories,
    isLoading: categoriesLoading
  } = useServiceCategories();
  const {
    data: topEarners,
    isLoading: earnersLoading
  } = useTopEarners(5);
  const {
    data: invitedTasks,
    isLoading: invitedLoading
  } = useInvitedTasks(user?.id);
  const {
    data: monthlyStats,
    isLoading: monthlyStatsLoading
  } = useTaskerMonthlyStats(user?.id);
  const {
    data: recentReviews,
    isLoading: reviewsLoading
  } = useRecentReviewsReceived(user?.id, 5);
  const {
    data: pendingActions,
    isLoading: pendingActionsLoading
  } = usePendingTaskerActions(user?.id);
  const {
    completion: profileCompletion,
    loading: profileCompletionLoading
  } = useProfileCompletion(user?.id);
  const {
    data: suspensionStatus
  } = useSuspensionStatus(user?.id);
  const {
    prefetchOnHover
  } = usePrefetchTaskDetails();
  const {
    data: liveRating
  } = useLiveRating(user?.id);
  const {
    data: pendingBidsCount = 0,
    isLoading: pendingBidsLoading
  } = usePendingBidsCount(user?.id);
  const {
    favoriteTasks,
    isLoadingTasks: favoritesLoading
  } = useFavoriteTasks();
  const navigate = useNavigate();

  // Unified page loading state - show skeleton until all critical data is loaded
  const isPageLoading = pendingActionsLoading || recommendedLoading || invitedLoading || monthlyStatsLoading || profileCompletionLoading;

  // Calculate stats from real data
  const activeTasks = myTasks.filter(t => ['in_progress', 'assigned', 'assigned_funded', 'funded', 'completion_requested', 'awaiting_review', 'issue_raised', 'disputed'].includes(t.status));
  const completedCount = myTasks.filter(t => t.status === 'completed').length;

  // Use live rating from reviews table, fallback to profile rating
  const currentRating = liveRating?.rating ?? profile?.rating ?? 0;

  // Build requirements for effective tier calculation
  const requirements: TierRequirements = {
    earnings90Days,
    completionRate: taskerMetrics?.completionRate ?? 100,
    rating: currentRating || 5.0,
    strikes: taskerMetrics?.strikes ?? 0
  };

  // Calculate effective tier with all requirements
  const tierEligibility = calculateEffectiveTier(requirements);
  const tierInfo = getTierProgress(earnings90Days);

  // Use effective tier for display
  const effectiveTier = tierEligibility.effectiveTier;
  const currentTierEmoji = tierThresholds[effectiveTier].emoji;
  const currentTierLabel = tierThresholds[effectiveTier].label;
  const nextTierLabel = tierInfo.nextTier ? tierInfo.nextTier.charAt(0).toUpperCase() + tierInfo.nextTier.slice(1) : null;
  const stats = [{
    label: "Pending Bids",
    value: pendingBidsLoading ? "..." : pendingBidsCount.toString(),
    icon: Send,
    iconBg: "bg-amber-500/10",
    iconColor: "text-amber-600",
    onClick: () => navigate('/tasker-my-tasks?tab=bids')
  }, {
    label: "Active Jobs",
    value: activeTasks.length.toString(),
    icon: Briefcase,
    iconBg: "bg-primary/10",
    iconColor: "text-primary",
    onClick: () => navigate('/tasker-my-tasks?filter=in_progress')
  }, {
    label: "Completed",
    value: completedCount.toString(),
    icon: CheckCircle,
    iconBg: "bg-blue-500/10",
    iconColor: "text-blue-600",
    onClick: () => navigate('/tasker-my-tasks?filter=completed')
  }, {
    label: "Rating",
    value: currentRating > 0 ? `${currentRating.toFixed(1)}★` : "No reviews",
    icon: Star,
    iconBg: "bg-amber-500/10",
    iconColor: "text-amber-600",
    onClick: () => navigate('/my-reviews')
  }];
  const heroSlides = [{
    title: nextTierLabel ? `Level up to ${nextTierLabel} Tier` : "You're at the Top!",
    subtitle: nextTierLabel ? `Earn R${tierInfo.earningsToNext.toLocaleString()} more to unlock lower fees! ${currentTierEmoji}` : "You've reached Lion tier - the highest level! 🦁",
    bgColor: "bg-gradient-to-br from-primary/90 to-primary",
    textColor: "text-primary-foreground",
    buttonText: "View Progress",
    badge: nextTierLabel ? `${tierInfo.progress.toFixed(0)}% Complete` : "Max Tier!",
    badgeColor: "bg-primary-foreground/20 text-primary-foreground border-primary-foreground/30",
    image: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=400",
    onClick: () => navigate('/tier-progress')
  }, {
    title: profile?.kyc_status === 'verified' ? "You're Verified! ✓" : "Boost Your Earnings",
    subtitle: profile?.kyc_status === 'verified' ? "Enjoy priority jobs and instant payouts 💰" : "Get verified for priority jobs and instant payouts 💰",
    bgColor: "bg-gradient-to-br from-secondary to-muted",
    textColor: "text-foreground",
    buttonText: profile?.kyc_status === 'verified' ? "View Profile" : "Get Verified",
    badge: profile?.kyc_status === 'verified' ? "Verified" : "Not Verified",
    badgeColor: profile?.kyc_status === 'verified' ? "bg-success text-success-foreground border-success" : "bg-muted text-muted-foreground border-muted",
    image: "https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?w=400",
    onClick: () => navigate('/profile-page')
  }, 
  // Only show rating card if user is top rated (4.5+)
  ...(currentRating >= 4.5 ? [{
    title: `${currentRating.toFixed(1)} ★ Rating`,
    subtitle: `You're a top-rated tasker with ${liveRating?.totalReviews || profile?.total_reviews || 0} reviews!`,
    bgColor: "bg-gradient-to-br from-warning to-amber-500",
    textColor: "text-warning-foreground",
    buttonText: "View Reviews",
    badge: "Top Rated",
    badgeColor: "bg-background/20 text-warning-foreground border-background/30",
    image: "https://images.unsplash.com/photo-1533227268428-f9ed0900fb3b?w=400",
    onClick: () => navigate('/reviews')
  }] : [])];
  const promos = [{
    icon: Award,
    text: "Get KYC verified",
    subtitle: "Instant payouts & priority matching",
    iconBg: "bg-amber-500/10",
    iconColor: "text-amber-600"
  }, {
    icon: Target,
    text: "Refer fellow taskers",
    subtitle: "Earn R100 per signup",
    iconBg: "bg-emerald-500/10",
    iconColor: "text-emerald-600"
  }];

  // Profile completeness check
  const incompleteItems = profileCompletion?.items.filter(item => !item.completed) || [];
  const showCompleteProfile = profileCompletion && profileCompletion.percentage < 100;

  // Sidebar Content Component (for desktop right column)
  const SidebarContent = () => <div className="space-y-4">
      {/* Stats Cards - 2x2 Grid */}
      <div>
        <h3 className="text-sm font-semibold text-foreground mb-2">Your Stats</h3>
        <div className="grid grid-cols-2 gap-2">
          {stats.map(stat => <button key={stat.label} onClick={stat.onClick} className="border border-border rounded-xl bg-card p-2 flex flex-col gap-1 hover:scale-[0.98] active:scale-95 transition-all">
              <div className="flex items-center gap-1.5">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${stat.iconBg}`}>
                  <stat.icon className={`w-3 h-3 ${stat.iconColor}`} />
                </div>
                <div className="text-[10px] font-medium text-muted-foreground">{stat.label}</div>
              </div>
              <div className="text-lg font-bold text-foreground">{stat.value}</div>
            </button>)}
        </div>
        
        {/* Wallet Balance Card */}
        {user && <button onClick={() => navigate('/wallet')} className="w-full border border-border rounded-xl bg-gradient-to-r from-primary/5 to-success/5 p-4 hover:shadow-md active:scale-[0.99] transition-all">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-muted-foreground">Wallet Balance</span>
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Wallet className="w-5 h-5 text-primary" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-left">
              <div>
                <div className="text-[10px] text-muted-foreground">Total</div>
                <div className="text-sm font-bold text-foreground">
                  {walletLoading && tradeSafeLoading ? "..." : formatCurrency(wallet ? totalBalance : (tradeSafeBalance || 0))}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-muted-foreground">Available</div>
                <div className="text-sm font-bold text-success">
                  {walletLoading && tradeSafeLoading ? "..." : formatCurrency(wallet ? availableBalance : (tradeSafeBalance || 0))}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-muted-foreground">Held</div>
                <div className="text-sm font-bold text-amber-600">
                  {walletLoading ? "..." : formatCurrency(heldBalance)}
                </div>
              </div>
            </div>
          </button>}
      </div>

      <div className="border border-success/50 rounded-xl bg-card p-3">
        <div className="flex items-center justify-between mb-1">
          <div className="text-xs text-muted-foreground">This Week's Earnings</div>
          <button onClick={() => navigate('/wallet')} className="text-[10px] text-primary font-semibold">Withdraw →</button>
        </div>
        <div className="text-xl font-bold text-foreground">{weeklyEarningsLoading ? "..." : formatCurrency(weeklyEarnings)}</div>
        {earningsTrend !== 0 && !weeklyEarningsLoading && <div className={`text-[10px] font-semibold flex items-center gap-1 mt-0.5 ${earningsTrend >= 0 ? 'text-success' : 'text-destructive'}`}>
            <TrendingUp className={`w-3 h-3 ${earningsTrend < 0 ? 'rotate-180' : ''}`} />
            {earningsTrend >= 0 ? '+' : ''}{earningsTrend.toFixed(0)}% from last week
          </div>}
      </div>

      {/* Complete Your Profile */}
      {showCompleteProfile && profileCompletion && <div className="border border-blue-500/30 rounded-xl bg-blue-500/10 p-3">
          <div className="flex items-center gap-2 mb-2">
            <ShieldCheck className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-foreground">Complete Profile</h3>
            <span className="ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-blue-500 text-white">
              {profileCompletion.percentage}%
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            {incompleteItems.slice(0, 3).map(item => (
              <button 
                key={item.label} 
                onClick={() => navigate(item.action || '/profile-page')} 
                className="flex items-center gap-2 p-2 rounded-xl bg-background hover:bg-muted transition-colors text-left"
              >
                <Circle className="w-3 h-3 text-blue-600" />
                <span className="text-xs text-foreground flex-1">{item.label}</span>
                <ChevronRight className="w-3 h-3 text-muted-foreground" />
              </button>
            ))}
          </div>
        </div>}

      {/* Attention Required */}
      {pendingActions && pendingActions.total > 0 && <div>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-5 h-5 rounded-full bg-destructive/10 flex items-center justify-center">
              <AlertTriangle className="w-3 h-3 text-destructive" />
            </div>
            <h3 className="text-sm font-bold text-foreground">Attention Required</h3>
            <span className="ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-destructive text-destructive-foreground">
              {pendingActions.total}
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            {pendingActions.readyToStart > 0 && <button onClick={() => navigate('/tasker-my-tasks?filter=assigned')} className="border border-emerald-500/30 rounded-xl bg-emerald-500/10 p-2 flex items-center gap-2 active:scale-[0.98] transition-transform">
                <Play className="w-4 h-4 text-emerald-600" />
                <span className="text-xs text-foreground flex-1 text-left">{pendingActions.readyToStart} ready to start</span>
              </button>}
            {pendingActions.inProgress > 0 && <button onClick={() => navigate('/tasker-my-tasks?filter=in_progress')} className="border border-amber-500/30 rounded-xl bg-amber-500/10 p-2 flex items-center gap-2 active:scale-[0.98] transition-transform">
                <Clock className="w-4 h-4 text-amber-600" />
                <span className="text-xs text-foreground flex-1 text-left">{pendingActions.inProgress} in progress</span>
              </button>}
            {pendingActions.unreadMessages > 0 && <button onClick={() => navigate('/messages?filter=unread')} className="border border-blue-500/30 rounded-xl bg-blue-500/10 p-2 flex items-center gap-2 active:scale-[0.98] transition-transform">
                <MessageCircle className="w-4 h-4 text-blue-600" />
                <span className="text-xs text-foreground flex-1 text-left">{pendingActions.unreadMessages} unread messages</span>
              </button>}
          </div>
        </div>}

      {/* Tier Progress - Compact */}
      <div className="border border-border rounded-xl bg-gradient-to-br from-warning/10 to-card p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-warning" />
            <span className="text-xs font-semibold text-foreground">Tier Progress</span>
          </div>
          <div className="text-[10px] font-bold border border-warning bg-warning text-warning-foreground px-1.5 py-0.5 rounded-full">
            {currentTierLabel} {currentTierEmoji}
          </div>
        </div>
        <div className="h-1.5 bg-input rounded-full overflow-hidden border border-border mb-1.5">
          <div className="h-full bg-warning rounded-full transition-all duration-500" style={{
          width: `${tierInfo.progress}%`
        }} />
        </div>
        <div className="flex items-center justify-between">
          <div className="text-[10px] text-muted-foreground">
            {nextTierLabel ? `${tierInfo.progress.toFixed(0)}% toward ${nextTierLabel}` : 'Max tier!'}
          </div>
          <button onClick={() => navigate('/tier-progress')} className="text-[10px] font-semibold text-primary">Details →</button>
        </div>
      </div>

      {/* Month at a Glance - Compact */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <Calendar className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">This Month</h3>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="border border-border rounded-xl bg-card p-2 text-center">
            <div className="text-lg font-bold text-foreground">{monthlyStats?.tasksCompleted || 0}</div>
            <div className="text-[10px] text-muted-foreground">Completed</div>
          </div>
          <div className="border border-border rounded-xl bg-card p-2 text-center">
            <div className="text-lg font-bold text-success">{monthlyStatsLoading ? "..." : `R${(monthlyStats?.earningsThisMonth || 0).toLocaleString()}`}</div>
            <div className="text-[10px] text-muted-foreground">Earned</div>
          </div>
        </div>
      </div>
    </div>;

  // Show unified skeleton while critical data loads
  if (isPageLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col lg:pl-64">
        <TaskerHomeSkeleton />
        <BottomNav />
      </div>
    );
  }

  return <motion.div 
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{ duration: 0.3, ease: "easeOut" }}
    className="min-h-screen bg-background flex flex-col lg:pl-64"
  >
      {/* Suspension Banner - Full Width at Top */}
      {suspensionStatus?.isSuspended && <div className="bg-destructive text-destructive-foreground px-4 py-3 lg:ml-0">
          <div className="max-w-[100vw] sm:max-w-xl md:max-w-3xl lg:max-w-5xl mx-auto flex items-center gap-3">
            <Ban className="w-5 h-5 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold">Account Suspended</p>
              <p className="text-xs opacity-90">
                You cannot bid on or accept new tasks. {suspensionStatus.daysRemaining} days remaining until suspension ends.
              </p>
            </div>
            <button onClick={() => navigate('/profile-page')} className="text-xs font-semibold bg-destructive-foreground/20 hover:bg-destructive-foreground/30 px-3 py-1.5 rounded-full transition-colors flex-shrink-0">
              View Details
            </button>
          </div>
        </div>}

      {/* Header - Full Width */}
      <div className="bg-primary-solid px-3 md:px-6 lg:px-8 pb-4 lg:rounded-none rounded-b-xl border-b border-border">
        <div className="max-w-[100vw] sm:max-w-xl md:max-w-3xl lg:max-w-none mx-auto w-full">
          <div className="flex items-center justify-between mb-2.5 pt-3">
            <div className="flex items-center gap-2.5">
              <button onClick={() => navigate('/profile')} className="w-9 h-9 rounded-full overflow-hidden border border-border bg-muted flex items-center justify-center">
                {profile?.avatar_url ? <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover" /> : <User className="w-5 h-5 text-muted-foreground" />}
              </button>
              <div className="flex flex-col leading-tight">
                <div className="text-[15px] font-semibold text-primary-foreground">Welcome back, {profile?.first_name || 'Tasker'} {currentTierEmoji}</div>
                <div className="text-xs text-primary-foreground/90">Ready to earn today?</div>
              </div>
            </div>
            <button onClick={() => navigate('/notifications')} className="relative min-w-[44px] min-h-[44px] flex items-center justify-center active:scale-95 transition-transform">
              <Bell className="w-[22px] h-[22px] text-primary-foreground" />
              {unreadCount > 0 && <span className="absolute top-1 right-1 min-w-[14px] h-[14px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center border border-border">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>}
            </button>
          </div>
          
          {/* Search Bar */}
          <button onClick={() => navigate('/discover', {
          state: {
            focusSearch: true
          }
        })} className="w-full flex items-center gap-2 bg-card border border-border rounded-full px-3 py-2 min-h-[36px] active:bg-muted transition-colors">
            <Search className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
            <span className="text-[13px] text-muted-foreground flex-1 text-left">Search for tasks near you…</span>
            
          </button>
        </div>
      </div>

      {/* Content Area - 2 Column Layout on Desktop */}
      <div className="flex-1 overflow-y-auto overscroll-contain pb-28">
        <div className="w-full">
          {/* Hero Carousel - Full Width Spanning Both Columns */}
          <div className="px-3 lg:px-8 pt-2.5 pb-3">
            <div className="flex gap-3 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-2 lg:grid lg:grid-cols-3 lg:overflow-visible lg:snap-none">
              {heroSlides.map((slide, idx) => <div key={idx} className={`snap-start shrink-0 w-[85%] sm:w-[45%] lg:w-full rounded-2xl flex items-stretch relative overflow-hidden group shadow-lg hover:shadow-xl transition-all duration-300 active:scale-[0.98] min-h-[107px] ${slide.bgColor} ${slide.textColor}`}>
                  <div className="flex flex-col justify-between flex-1 z-10 p-3 pr-1.5">
                    <div>
                      {slide.badge && <Badge variant="outline" className={`mb-1.5 font-bold text-[8px] px-1.5 py-0.5 border ${slide.badgeColor}`}>
                          {slide.badge}
                        </Badge>}
                      <h3 className="text-sm font-black mb-1 leading-tight drop-shadow-sm">{slide.title}</h3>
                      {slide.subtitle && <p className="text-[10px] opacity-95 leading-snug">{slide.subtitle}</p>}
                    </div>
                    <button onClick={slide.onClick} className="bg-background text-foreground hover:bg-background/90 shadow-lg w-fit font-bold mt-2 px-2.5 py-1 rounded-full text-[11px] h-auto flex items-center gap-1">
                      {slide.buttonText}
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="relative w-[45%] flex items-center justify-center overflow-hidden">
                    <img src={slide.image} alt={slide.title} className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                    <div className="absolute inset-0 bg-gradient-to-l from-transparent via-transparent to-current opacity-40" />
                  </div>
                </div>)}
            </div>
          </div>

          {/* Two Column Layout */}
          <div className="lg:flex lg:gap-6 lg:px-8">
            {/* Main Content Column */}
            <div className="flex-1 lg:min-w-0">

              {/* Mobile-only: Wallet Balance Card */}
              <div className="lg:hidden px-3 md:px-6 pb-3">
                {user && <button onClick={() => navigate('/wallet')} className="w-full border border-border rounded-xl bg-gradient-to-r from-primary/5 to-success/5 p-5 hover:shadow-md active:scale-[0.99] transition-all relative overflow-hidden">
                    {/* Decorative circles */}
                    <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-primary/5" />
                    <div className="absolute -bottom-4 -left-4 w-16 h-16 rounded-full bg-success/5" />
                    
                    <div className="relative">
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-left">
                          <div className="text-[11px] text-muted-foreground tracking-wide">Total Balance</div>
                          <div className="text-xl font-bold text-foreground">
                            {walletLoading && tradeSafeLoading ? "..." : formatCurrency(wallet ? totalBalance : (tradeSafeBalance || 0))}
                          </div>
                        </div>
                        <div className="w-11 h-11 rounded-xl bg-primary/15 flex items-center justify-center shadow-sm">
                          <Wallet className="w-5 h-5 text-primary" />
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3 pt-1">
                        <div className="flex-1 text-left">
                          <div className="text-[10px] text-muted-foreground tracking-wide mb-0.5">Available</div>
                          <div className="text-base font-semibold text-success">
                            {walletLoading && tradeSafeLoading ? "..." : formatCurrency(wallet ? availableBalance : (tradeSafeBalance || 0))}
                          </div>
                        </div>
                        <div className="flex-1 text-right">
                          <div className="text-[10px] text-muted-foreground tracking-wide mb-0.5">Held in Escrow</div>
                          <div className="text-base font-semibold text-amber-600">
                            {walletLoading ? "..." : formatCurrency(heldBalance)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </button>}
              </div>

              {/* Mobile-only: Stats Cards */}
              <div className="lg:hidden px-3 md:px-6 pb-3">
                <h2 className="text-[15px] font-semibold text-foreground mb-2.5">Your Stats</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3">
                  {stats.map(stat => <button key={stat.label} onClick={stat.onClick} className="border border-border rounded-xl bg-card p-3 flex flex-col gap-1.5 min-h-[72px] hover:scale-[0.98] active:scale-95 transition-all shadow-sm hover:shadow-md">
                      <div className="flex items-center gap-2">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${stat.iconBg}`}>
                          <stat.icon className={`w-4 h-4 ${stat.iconColor}`} />
                        </div>
                        <div className="text-xs font-medium text-muted-foreground text-left">{stat.label}</div>
                      </div>
                      <div className="text-xl font-bold text-foreground">{stat.value}</div>
                    </button>)}
                </div>
              </div>

              {/* Mobile-only: Complete Your Profile */}
              {showCompleteProfile && profileCompletion && <div className="lg:hidden px-3 md:px-6 pb-3 border-t border-border pt-3">
                  <div className="border border-blue-500/30 rounded-3xl bg-blue-500/10 p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <ShieldCheck className="w-5 h-5 text-blue-600" />
                      <h2 className="text-[15px] font-bold text-foreground">Complete Your Profile</h2>
                      <span className="ml-auto text-xs font-bold px-2 py-0.5 rounded-full bg-blue-500 text-white">
                        {profileCompletion.percentage}%
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mb-3">Complete your profile to get more visibility and higher recommendation scores.</p>
                    <div className="flex flex-col gap-2">
                      {incompleteItems.map(item => <button key={item.label} onClick={() => navigate(item.action || '/profile-page')} className="flex items-center gap-3 p-3 rounded-xl bg-background hover:bg-muted transition-colors">
                          <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
                            <Circle className="w-4 h-4 text-blue-600" />
                          </div>
                          <span className="text-sm font-medium text-foreground flex-1 text-left">{item.label}</span>
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        </button>)}
                    </div>
                  </div>
                </div>}

              {/* Mobile-only: Attention Required */}
              {pendingActions && pendingActions.total > 0 && <div className="lg:hidden px-3 md:px-6 pb-3 border-t border-border pt-3">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-6 h-6 rounded-full bg-destructive/10 flex items-center justify-center">
                      <AlertTriangle className="w-3.5 h-3.5 text-destructive" />
                    </div>
                    <h2 className="text-[15px] font-bold text-foreground">Attention Required</h2>
                    <span className="ml-auto text-xs font-bold px-2 py-0.5 rounded-full bg-destructive text-destructive-foreground">
                      {pendingActions.total}
                    </span>
                  </div>
                  <div className="flex flex-col gap-2">
                      {pendingActions.readyToStart > 0 && <button onClick={() => navigate('/tasker-my-tasks?filter=assigned')} className="border border-emerald-500/30 rounded-xl bg-emerald-500/10 p-3 flex items-center gap-3 active:scale-[0.98] transition-transform">
                          <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center">
                            <Play className="w-5 h-5 text-emerald-600" />
                          </div>
                          <div className="flex-1 text-left">
                            <div className="text-sm font-semibold text-foreground">Ready to Start</div>
                            <div className="text-xs text-muted-foreground">{pendingActions.readyToStart} task{pendingActions.readyToStart !== 1 ? 's' : ''} waiting for you to begin</div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        </button>}
                      {pendingActions.inProgress > 0 && <button onClick={() => navigate('/tasker-my-tasks?filter=in_progress')} className="border border-amber-500/30 rounded-xl bg-amber-500/10 p-3 flex items-center gap-3 active:scale-[0.98] transition-transform">
                          <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center">
                            <Clock className="w-5 h-5 text-amber-600" />
                          </div>
                          <div className="flex-1 text-left">
                            <div className="text-sm font-semibold text-foreground">In Progress</div>
                            <div className="text-xs text-muted-foreground">{pendingActions.inProgress} task{pendingActions.inProgress !== 1 ? 's' : ''} need to be completed</div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        </button>}
                      {pendingActions.disputed > 0 && <button onClick={() => navigate('/tasker-my-tasks?filter=disputed')} className="border border-red-500/30 rounded-xl bg-red-500/10 p-3 flex items-center gap-3 active:scale-[0.98] transition-transform">
                          <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
                            <AlertOctagon className="w-5 h-5 text-red-600" />
                          </div>
                          <div className="flex-1 text-left">
                            <div className="text-sm font-semibold text-foreground">Disputed Tasks</div>
                            <div className="text-xs text-muted-foreground">{pendingActions.disputed} task{pendingActions.disputed !== 1 ? 's' : ''} under dispute</div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        </button>}
                      {pendingActions.amendmentsToRespond > 0 && <button onClick={() => navigate('/tasker-my-tasks?filter=issue_raised')} className="border border-rose-500/30 rounded-xl bg-rose-500/10 p-3 flex items-center gap-3 active:scale-[0.98] transition-transform">
                          <div className="w-10 h-10 rounded-full bg-rose-500/20 flex items-center justify-center">
                            <AlertTriangle className="w-5 h-5 text-rose-600" />
                          </div>
                          <div className="flex-1 text-left">
                            <div className="text-sm font-semibold text-foreground">Issue Requests</div>
                            <div className="text-xs text-muted-foreground">{pendingActions.amendmentsToRespond} issue{pendingActions.amendmentsToRespond !== 1 ? 's' : ''} need your response</div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        </button>}
                      {pendingActions.unreadMessages > 0 && <button onClick={() => navigate('/messages?filter=unread')} className="border border-blue-500/30 rounded-xl bg-blue-500/10 p-3 flex items-center gap-3 active:scale-[0.98] transition-transform">
                          <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
                            <MessageCircle className="w-5 h-5 text-blue-600" />
                          </div>
                          <div className="flex-1 text-left">
                            <div className="text-sm font-semibold text-foreground">Unread Messages</div>
                            <div className="text-xs text-muted-foreground">{pendingActions.unreadMessages} message{pendingActions.unreadMessages !== 1 ? 's' : ''} awaiting reply</div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        </button>}
                  </div>
                </div>}

              {/* Recommended For You */}
              {(() => {
              const recommendedList = (recommendedTasks as any[] || []).slice(0, 4);
              if (recommendedList.length === 0) {
                return <div className="px-3 lg:px-0 md:px-6 pb-3 border-t border-border pt-3">
                      <div className="flex items-center gap-2 mb-2">
                        <Sparkles className="w-4 h-4 text-primary" />
                        <h2 className="text-[15px] font-semibold text-foreground">Recommended For You</h2>
                      </div>
                      <div className="border border-border rounded-xl bg-card p-6 text-center">
                        <p className="text-sm text-muted-foreground">
                          No recommended tasks at the moment. Complete your profile and add skills to get better matches!
                        </p>
                      </div>
                    </div>;
              }
              return <div className="px-3 lg:px-0 md:px-6 pb-3 border-t border-border pt-3">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-primary" />
                        <h2 className="text-[15px] font-semibold text-foreground">Recommended For You</h2>
                      </div>
                      <button onClick={() => navigate('/discover?filter=recommended')} className="text-xs text-primary font-semibold">View All →</button>
                    </div>
                    <div className="flex flex-col gap-2 lg:grid lg:grid-cols-2">
                      {recommendedList.map(task => {
                    const bidCount = task.bid_count || 0;
                    const isLowCompetition = bidCount === 0;
                    const isUrgent = task.is_urgent;
                    const matchScore = task.matchScore || 0;
                    const accentColor = matchScore >= 70 ? 'hsl(var(--success))' : matchScore >= 50 ? 'hsl(45, 93%, 47%)' : 'hsl(var(--muted-foreground))';
                    return <button key={task.id} onClick={() => navigate(`/task/${task.id}`)} {...prefetchOnHover(task.id)} className="border border-border rounded-xl bg-card p-0 flex items-stretch gap-0 active:scale-[0.98] transition-transform text-left overflow-hidden lg:pl-0 lg:pr-3 lg:py-0 lg:gap-3 lg:border-primary/50">
                            {/* Left accent bar - mobile only */}
                            <div 
                              className="w-1.5 rounded-l-xl flex-shrink-0 lg:hidden"
                              style={{ backgroundColor: accentColor }}
                            />
                            
                            {/* Desktop image - hidden on mobile */}
                            <LazyImage src={task.attachments?.[0] || getCategoryImage(task.category_slug)} alt={task.title} containerClassName="hidden lg:block w-24 flex-shrink-0" className="w-full h-full object-cover" />
                            
                            <div className="flex-1 min-w-0 flex flex-col gap-1.5 p-3 lg:py-3 lg:px-0 relative">
                              {/* Match Score - Top Right */}
                              <div className="absolute top-3 right-3 flex items-center gap-1 text-[11px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full lg:hidden">
                                <Target className="w-3 h-3" />
                                {matchScore}%
                              </div>
                              
                              {/* Title */}
                              <div className="text-[14px] font-bold text-foreground line-clamp-2 leading-tight pr-16 lg:pr-0 lg:text-[13px] lg:font-semibold lg:line-clamp-1">{task.title}</div>
                              
                              {/* Category */}
                              <div className="text-xs text-primary font-medium truncate">{task.category || task.category_slug?.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'General'}</div>
                              
                              {/* Location */}
                              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                <MapPin className="w-3 h-3 flex-shrink-0" />
                                <span className="line-clamp-1">{task.location || 'Remote'}</span>
                              </div>
                              
                              {/* Urgent Badge */}
                              {isUrgent && <div className="flex items-center">
                                <div className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-destructive/10 text-destructive border border-destructive/30">
                                  Urgent
                                </div>
                              </div>}
                              
                              {/* Badges + Budget */}
                              <div className="flex items-center justify-between pt-1.5 border-t border-border/50 mt-0.5">
                                <div className="flex items-center gap-1.5">
                                  {isLowCompetition && <div className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/30">
                                      No bids
                                    </div>}
                                </div>
                                <div className="text-sm font-bold text-primary lg:text-[11px] lg:font-semibold lg:border lg:border-border lg:px-2 lg:py-0.5 lg:rounded-full lg:bg-success lg:text-success-foreground">
                                  {formatTaskBudget({
                                budget: task.budget,
                                budget_type: task.budget_type,
                                min_budget: task.min_budget,
                                max_budget: task.max_budget,
                                hourly_rate: task.hourly_rate,
                                estimated_hours: task.estimated_hours
                              }, (task as any).accepted_bid?.amount ?? null)}
                                </div>
                              </div>
                            </div>
                          </button>;
                  })}
                    </div>
                  </div>;
            })()}

              {/* Tasks You're Invited To */}
              {invitedTasks && invitedTasks.length > 0 && <div className="px-3 lg:px-0 md:px-6 pb-3 border-t border-border pt-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-violet-500/10 flex items-center justify-center">
                        <Mail className="w-3.5 h-3.5 text-violet-600" />
                      </div>
                      <h2 className="text-[15px] font-bold text-foreground">You're Invited!</h2>
                    </div>
                    <button onClick={() => navigate('/discover?filter=invited')} className="text-xs text-primary font-semibold lg:hidden">View All →</button>
                  </div>
                  <div className="flex gap-2 overflow-x-auto scrollbar-hide lg:grid lg:grid-cols-3 lg:overflow-visible">
                      {invitedTasks.map((task: any) => <button key={task.id} onClick={() => navigate(`/task/${task.id}`)} {...prefetchOnHover(task.id)} className="min-w-[260px] lg:min-w-0 border-2 border-violet-500/50 rounded-xl bg-card flex flex-col active:scale-[0.98] transition-transform text-left overflow-hidden">
                          <div className="w-full h-[100px] border-b border-border relative">
                            <LazyImage src={task.attachments?.[0] || getCategoryImage(task.category_slug)} alt={task.title} containerClassName="w-full h-full" className="w-full h-full object-cover" />
                            <div className="absolute top-2 left-2 text-[10px] font-bold px-2 py-1 rounded-full bg-gradient-to-r from-violet-500 to-purple-500 text-white flex items-center gap-1 z-10">
                              <Mail className="w-3 h-3" />
                              You're Invited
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
                                {formatTaskBudget({
                          budget: task.budget,
                          budget_type: task.budget_type,
                          min_budget: task.min_budget,
                          max_budget: task.max_budget,
                          hourly_rate: task.hourly_rate,
                          estimated_hours: task.estimated_hours
                        }, (task as any).accepted_bid?.amount ?? null)}
                              </div>
                            </div>
                            <div className="flex items-center justify-between mt-1">
                              <div className="text-xs text-muted-foreground flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {formatDistanceToNow(new Date(task.created_at), {
                          addSuffix: true
                        })}
                              </div>
                              <div className="text-xs font-semibold text-violet-600">Bid →</div>
                            </div>
                          </div>
                        </button>)}
                  </div>
                </div>}

              {/* Saved/Favorite Tasks */}
              {favoriteTasks && favoriteTasks.length > 0 && (
                <div className="px-3 lg:px-0 md:px-6 pb-3 border-t border-border pt-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center">
                        <Heart className="w-3.5 h-3.5 text-primary fill-primary" />
                      </div>
                      <h2 className="text-[15px] font-bold text-foreground">Saved Tasks</h2>
                    </div>
                    <button onClick={() => navigate('/favorites')} className="text-xs text-primary font-semibold">View All →</button>
                  </div>
                  <div className="flex gap-2 overflow-x-auto scrollbar-hide lg:grid lg:grid-cols-3 lg:overflow-visible">
                    {favoriteTasks.slice(0, 3).map((task: any) => (
                      <button 
                        key={task.id} 
                        onClick={() => navigate(`/tasks/${task.id}`)} 
                        {...prefetchOnHover(task.id)} 
                        className="min-w-[260px] lg:min-w-0 border-2 border-primary/30 rounded-xl bg-card flex flex-col active:scale-[0.98] transition-transform text-left overflow-hidden"
                      >
                        <div className="p-3 flex flex-col gap-2">
                          <div className="flex items-center gap-2">
                            {task.is_urgent && (
                              <Badge variant="destructive" className="text-[10px]">Urgent</Badge>
                            )}
                            <Badge variant="outline" className="text-[10px] capitalize">
                              {task.status?.replace(/_/g, ' ')}
                            </Badge>
                          </div>
                          <div className="text-[13px] font-semibold text-foreground line-clamp-2">{task.title}</div>
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <MapPin className="w-3 h-3" />
                            <span className="line-clamp-1">{task.location || 'Remote'}</span>
                          </div>
                          <div className="flex items-center justify-between mt-1 pt-2 border-t border-border">
                            <div className="text-xs text-muted-foreground flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatDistanceToNow(new Date(task.created_at), { addSuffix: true })}
                            </div>
                            <div className="text-sm font-bold text-primary">
                              R{task.budget?.toLocaleString()}
                            </div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Mobile-only: Earnings Summary */}
              <div className="lg:hidden px-3 md:px-6 pb-3 border-t border-border pt-3">
                <h2 className="text-[15px] font-semibold text-foreground mb-2">This Week's Earnings</h2>
                <div className="border border-success/50 rounded-xl bg-card p-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex flex-col gap-0.5">
                      <div className="text-xs text-muted-foreground">Total Earned</div>
                      <div className="text-2xl font-bold text-foreground">{weeklyEarningsLoading ? "..." : formatCurrency(weeklyEarnings)}</div>
                      {earningsTrend !== 0 && !weeklyEarningsLoading && <div className={`text-xs font-semibold flex items-center gap-1 ${earningsTrend >= 0 ? 'text-success' : 'text-destructive'}`}>
                          <TrendingUp className={`w-3 h-3 ${earningsTrend < 0 ? 'rotate-180' : ''}`} />
                          {earningsTrend >= 0 ? '+' : ''}{earningsTrend.toFixed(0)}% from last week
                        </div>}
                    </div>
                  </div>
                  <button onClick={() => navigate('/wallet')} className="px-3 py-2 rounded-full bg-primary text-primary-foreground text-xs font-semibold">
                    Withdraw
                  </button>
                </div>
              </div>

              {/* Mobile-only: Your Month at a Glance */}
              <div className="lg:hidden px-3 md:px-6 pb-3 border-t border-border pt-3">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="w-4 h-4 text-primary" />
                  <h2 className="text-[15px] font-semibold text-foreground">Your Month at a Glance</h2>
                </div>
                {monthlyStats ? <div className="grid grid-cols-2 gap-2">
                    <div className="border border-border rounded-xl bg-card p-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-primary/10">
                          <CheckCircle className="w-4 h-4 text-primary" />
                        </div>
                        <div className="text-xs font-medium text-muted-foreground">Tasks Completed</div>
                      </div>
                      <div className="text-2xl font-bold text-foreground text-center mt-1.5">{monthlyStats.tasksCompleted}</div>
                    </div>
                    <div className="border border-border rounded-xl bg-card p-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-success/10">
                          <DollarSign className="w-4 h-4 text-success" />
                        </div>
                        <div className="text-xs font-medium text-muted-foreground">Total Earnings</div>
                      </div>
                      <div className="text-2xl font-bold text-foreground text-center mt-1.5">{monthlyStatsLoading ? "..." : `R${(monthlyStats?.earningsThisMonth || 0).toLocaleString()}`}</div>
                    </div>
                    <div className="border border-border rounded-xl bg-card p-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-amber-500/10">
                          <Star className="w-4 h-4 text-amber-500" />
                        </div>
                        <div className="text-xs font-medium text-muted-foreground">Avg. Rating</div>
                      </div>
                      <div className="text-2xl font-bold text-foreground flex items-center justify-center gap-1 mt-1.5">
                        {monthlyStats.avgRatingReceived || '—'}
                        {monthlyStats.avgRatingReceived && <Star className="w-4 h-4 text-warning fill-warning" />}
                      </div>
                    </div>
                    <div className="border border-border rounded-xl bg-card p-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-secondary">
                          <Quote className="w-4 h-4 text-foreground" />
                        </div>
                        <div className="text-xs font-medium text-muted-foreground">Reviews Received</div>
                      </div>
                      <div className="text-2xl font-bold text-foreground text-center mt-1.5">{monthlyStats.reviewsCount}</div>
                    </div>
                  </div> : null}
              </div>

              {/* Top Earners This Week */}
              {(earnersLoading || topEarners && topEarners.length > 0) && <div className="px-3 lg:px-0 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-warning/10 flex items-center justify-center">
                        <Trophy className="w-3.5 h-3.5 text-warning-foreground" />
                      </div>
                      <h2 className="text-[15px] md:text-base font-bold text-foreground">Top Earners This Week</h2>
                    </div>
                    <button onClick={() => navigate('/leaderboard')} className="text-xs text-primary font-semibold">View All →</button>
                  </div>
                  <div className="flex gap-2 overflow-x-auto scrollbar-hide pt-3 lg:grid lg:grid-cols-5 lg:overflow-visible">
                    {earnersLoading ? Array.from({
                  length: 5
                }).map((_, i) => <div key={i} className="min-w-[120px] lg:min-w-0 border border-border rounded-xl bg-card p-3 flex flex-col items-center gap-2">
                          <Skeleton className="w-12 h-12 rounded-full" />
                          <Skeleton className="h-3 w-16" />
                          <Skeleton className="h-4 w-12" />
                        </div>) : topEarners && topEarners.length > 0 ? topEarners.map((earner, idx) => {
                  const rankColors = [{
                    bg: "bg-amber-500/20 border-amber-500/30",
                    badge: "bg-amber-500 text-white"
                  }, {
                    bg: "bg-slate-300/20 border-slate-400/30",
                    badge: "bg-slate-400 text-white"
                  }, {
                    bg: "bg-amber-700/20 border-amber-700/30",
                    badge: "bg-amber-700 text-white"
                  }, {
                    bg: "bg-primary/10 border-primary/20",
                    badge: "bg-primary text-primary-foreground"
                  }, {
                    bg: "bg-primary/10 border-primary/20",
                    badge: "bg-primary text-primary-foreground"
                  }];
                  const colorStyle = rankColors[idx];
                  const avatarColors = ["ring-amber-400", "ring-primary", "ring-emerald-400", "ring-blue-400", "ring-rose-400"];
                  return <div key={earner.user_id} className={`min-w-[160px] lg:min-w-0 border rounded-xl bg-card p-3 flex flex-col items-center gap-2 relative ${colorStyle.bg}`}>
                            <div className={`absolute top-2 left-2 w-5 h-5 rounded-full ${colorStyle.badge} flex items-center justify-center text-[10px] font-bold shadow-sm`}>
                              {idx + 1}
                            </div>
                            <div className={`relative w-14 h-14 rounded-full ring-2 ${avatarColors[idx % avatarColors.length]} overflow-hidden`}>
                              <img src={earner.avatar_url || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200"} alt={earner.first_name || "Tasker"} className="w-full h-full object-cover" />
                              {idx === 0 && <div className="absolute -top-1 -right-1 w-5 h-5 bg-amber-400 rounded-full flex items-center justify-center">
                                  <span className="text-[10px]">👑</span>
                                </div>}
                            </div>
                            <div className="text-[13px] font-semibold text-foreground text-center truncate w-full">
                              {earner.first_name || "Tasker"} {earner.last_name?.charAt(0) || ""}.
                            </div>
                            <div className="flex items-center gap-1 text-xs">
                              <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                              <span className="font-semibold text-foreground">{(earner.rating ?? 0).toFixed(1)}</span>
                              <span className="text-muted-foreground">
                                ({earner.total_reviews === 0 ? "no reviews" : earner.total_reviews === 1 ? "1 review" : `${earner.total_reviews} reviews`})
                              </span>
                            </div>
                            <div className="text-sm font-bold text-success">
                              R{earner.total_earned.toLocaleString()}
                            </div>
                            <div className="text-[10px] text-muted-foreground">
                              {earner.completed_tasks} task{earner.completed_tasks !== 1 ? 's' : ''}
                            </div>
                          </div>;
                }) : null}
                  </div>
                </div>}

              {/* Your Active Tasks */}
              {activeTasks.length > 0 && <div className="px-3 lg:px-0 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[15px] md:text-base font-semibold text-foreground">Your Active Tasks</h2>
                    <button onClick={() => navigate('/tasker-my-tasks')} className="text-xs text-foreground font-semibold lg:hidden">View All →</button>
                  </div>
                  <div className="flex gap-2 overflow-x-auto scrollbar-hide lg:grid lg:grid-cols-3 lg:overflow-visible">
                    {activeTasks.map(task => <button key={task.id} onClick={() => navigate(`/task/${task.id}`)} {...prefetchOnHover(task.id)} className="min-w-[260px] lg:min-w-0 border border-foreground/20 rounded-xl bg-card flex flex-col active:scale-[0.98] transition-transform text-left overflow-hidden">
                        <div className="w-full h-[100px] border-b border-border relative">
                          <LazyImage src={task.attachments?.[0] || getCategoryImage(task.category_slug)} alt={task.title} containerClassName="w-full h-full" className="w-full h-full object-cover" />
                          <div className="absolute top-2 left-2 text-[10px] font-bold px-2 py-1 rounded-full bg-foreground text-background capitalize flex items-center gap-1 shadow-md">
                            <RefreshCw className="w-3 h-3" />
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
                              {formatTaskBudget({
                          budget: task.budget,
                          budget_type: task.budget_type,
                          min_budget: task.min_budget,
                          max_budget: task.max_budget,
                          hourly_rate: task.hourly_rate,
                          estimated_hours: task.estimated_hours
                        }, (task as any).accepted_bid?.amount ?? null)}
                            </div>
                          </div>
                          <div className="flex items-center justify-between mt-1">
                            <div className="text-xs text-muted-foreground flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatDistanceToNow(new Date(task.created_at), {
                          addSuffix: true
                        })}
                            </div>
                            <div className="text-xs font-semibold text-foreground">Details →</div>
                          </div>
                        </div>
                      </button>)}
                  </div>
                </div>}

              {/* Browse Categories */}
              <div className="px-3 lg:px-0 md:px-6 pb-2 border-t border-border pt-3">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-[15px] md:text-base font-bold text-foreground">Browse by Category</h2>
                  <button onClick={() => navigate('/categories')} className="text-xs text-primary font-semibold">View all</button>
                </div>
              </div>
              <div className="overflow-x-auto scrollbar-hide lg:overflow-visible">
                <div className="flex gap-2 px-3 lg:px-0 md:px-6 pb-3 lg:grid lg:grid-cols-6">
                  {categoriesLoading ? Array.from({
                  length: 8
                }).map((_, i) => <div key={i} className="flex-shrink-0 w-[calc((100vw-40px)/3)] md:w-[120px] lg:w-full h-[100px] border border-border rounded-xl bg-card flex flex-col items-center justify-center gap-2 p-2">
                        <Skeleton className="w-8 h-8 rounded-full" />
                        <Skeleton className="h-3 w-14" />
                      </div>) : dbCategories && dbCategories.length > 0 ? dbCategories.map((cat, idx) => {
                  const Icon = getCategoryIcon(cat.icon);
                  const categoryColors = [{
                    bg: "bg-blue-100 dark:bg-blue-900/30",
                    color: "text-blue-600 dark:text-blue-400"
                  }, {
                    bg: "bg-green-100 dark:bg-green-900/30",
                    color: "text-green-600 dark:text-green-400"
                  }, {
                    bg: "bg-purple-100 dark:bg-purple-900/30",
                    color: "text-purple-600 dark:text-purple-400"
                  }, {
                    bg: "bg-orange-100 dark:bg-orange-900/30",
                    color: "text-orange-600 dark:text-orange-400"
                  }, {
                    bg: "bg-pink-100 dark:bg-pink-900/30",
                    color: "text-pink-600 dark:text-pink-400"
                  }, {
                    bg: "bg-cyan-100 dark:bg-cyan-900/30",
                    color: "text-cyan-600 dark:text-cyan-400"
                  }, {
                    bg: "bg-amber-100 dark:bg-amber-900/30",
                    color: "text-amber-600 dark:text-amber-400"
                  }, {
                    bg: "bg-indigo-100 dark:bg-indigo-900/30",
                    color: "text-indigo-600 dark:text-indigo-400"
                  }, {
                    bg: "bg-rose-100 dark:bg-rose-900/30",
                    color: "text-rose-600 dark:text-rose-400"
                  }, {
                    bg: "bg-teal-100 dark:bg-teal-900/30",
                    color: "text-teal-600 dark:text-teal-400"
                  }, {
                    bg: "bg-lime-100 dark:bg-lime-900/30",
                    color: "text-lime-600 dark:text-lime-400"
                  }, {
                    bg: "bg-violet-100 dark:bg-violet-900/30",
                    color: "text-violet-600 dark:text-violet-400"
                  }];
                  const colorStyle = categoryColors[idx % categoryColors.length];
                  return <button key={cat.id} onClick={() => navigate(`/discover?category=${cat.slug}`)} className="flex-shrink-0 w-[calc((100vw-40px)/3)] md:w-[120px] lg:w-full h-[100px] border border-border rounded-xl bg-card hover:border-primary/50 transition-colors flex flex-col items-center justify-center gap-2 p-2">
                          <div className={`w-8 h-8 rounded-full ${colorStyle.bg} flex items-center justify-center`}>
                            <Icon className={`w-4 h-4 ${colorStyle.color}`} />
                          </div>
                          <div className="text-[9px] font-medium text-foreground text-center line-clamp-2 leading-tight">{cat.name}</div>
                        </button>;
                }) : <div className="text-center py-4 text-muted-foreground text-sm">
                      No categories available
                    </div>}
                </div>
              </div>

              {/* Mobile-only: Tier Progress */}
              <div className="lg:hidden px-3 md:px-6 pb-3 border-t border-border pt-3">
                <div 
                  onClick={() => navigate('/tier-progress')} 
                  className="border border-border rounded-xl bg-gradient-to-br from-warning/10 to-card p-3 cursor-pointer hover:border-warning/50 transition-colors"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Award className="w-5 h-5 text-warning" />
                      <span className="text-[13px] font-semibold text-foreground">Tier Progress</span>
                    </div>
                    <div className="text-[11px] font-bold border border-warning bg-warning text-warning-foreground px-2 py-1 rounded-full">
                      {currentTierLabel} {currentTierEmoji}
                    </div>
                  </div>
                  <div className="h-2 bg-input rounded-full overflow-hidden border border-border mb-2">
                    <div className="h-full bg-warning rounded-full transition-all duration-500" style={{
                    width: `${tierInfo.progress}%`
                  }} />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="text-xs text-muted-foreground">
                      {nextTierLabel ? `${tierInfo.progress.toFixed(0)}% toward ${nextTierLabel} Tier` : 'Maximum tier reached!'}
                    </div>
                    <span className="text-xs font-semibold text-primary">Details →</span>
                  </div>
                </div>
              </div>

              {/* Recent Reviews Received */}
              {(reviewsLoading || recentReviews && recentReviews.length > 0) && <div className="px-3 lg:px-0 md:px-6 pb-3 border-t border-border pt-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Star className="w-4 h-4 text-amber-500" />
                      <h2 className="text-[15px] font-semibold text-foreground">Recent Reviews</h2>
                    </div>
                    <button onClick={() => navigate('/my-reviews')} className="text-xs text-primary font-semibold">View All →</button>
                  </div>
                  {reviewsLoading ? <div className="flex flex-col gap-2 lg:grid lg:grid-cols-2">
                      {[1, 2, 3].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}
                    </div> : recentReviews && recentReviews.length > 0 ? <div className="flex flex-col gap-2 lg:grid lg:grid-cols-2">
                      {recentReviews.map(review => <div key={review.id} className="border border-border rounded-xl bg-card p-3">
                          <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-full overflow-hidden bg-muted flex-shrink-0">
                              {review.rater_avatar_url ? <img src={review.rater_avatar_url} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center">
                                  <User className="w-5 h-5 text-muted-foreground" />
                                </div>}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between mb-1">
                                <div className="text-sm font-semibold text-foreground">
                                  {review.rater_first_name || 'Client'} {review.rater_last_name?.charAt(0) || ''}.
                                </div>
                                <div className="flex items-center gap-0.5">
                                  {Array.from({
                            length: 5
                          }).map((_, i) => <Star key={i} className={`w-3 h-3 ${i < review.rating ? 'text-amber-500 fill-amber-500' : 'text-muted-foreground'}`} />)}
                                </div>
                              </div>
                              {review.task_title && <div className="text-xs text-muted-foreground mb-1 line-clamp-1">
                                  For: {review.task_title}
                                </div>}
                              {review.comment && <div className="text-xs text-foreground line-clamp-2">
                                  "{review.comment}"
                                </div>}
                            </div>
                          </div>
                        </div>)}
                    </div> : null}
                </div>}

              {/* Promo Cards */}
              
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

      {/* Floating Action Button */}
      <button className="fixed right-4 bottom-[88px] w-12 h-12 rounded-full gradient-primary border border-border flex items-center justify-center shadow-lg active:scale-95 transition-transform z-40 lg:hidden">
        <Plus className="w-5 h-5 text-primary-foreground" />
      </button>
    </motion.div>;
};
export default TaskerHome;
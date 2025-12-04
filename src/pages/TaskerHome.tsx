import { Bell, Search, Mic, DollarSign, Briefcase, TrendingUp, Star, Timer, Award, Target, Zap, CheckCircle, Plus, MapPin, Clock, ChevronRight, Sparkles, Users, User, Trophy, Mail, AlertTriangle, MessageSquare, Calendar, ShieldCheck } from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import { useAuth } from "@/contexts/AuthContext";
import { useMyTasks, useOpenTasks } from "@/hooks/useTasks";
import { useWallet } from "@/hooks/useWallet";
import { useRecommendedTasks } from "@/hooks/useRecommendedTasks";
import { useNotifications } from "@/hooks/useNotifications";
import { useWalletAnalytics } from "@/hooks/useWalletAnalytics";
import { useServiceCategories } from "@/hooks/useServiceCategories";
import { useTopEarners } from "@/hooks/useTopEarners";
import { useInvitedTasks } from "@/hooks/useInvitedTasks";
import { useTaskerMonthlyStats } from "@/hooks/useTaskerMonthlyStats";
import { useRecentReviewsReceived } from "@/hooks/useRecentReviewsReceived";
import { usePendingTaskerActions } from "@/hooks/usePendingTaskerActions";
import { Skeleton } from "@/components/ui/skeleton";
import { getCategoryImage } from "@/lib/categoryImages";
import { getCategoryIcon } from "@/lib/iconMapping";
import { useNavigate } from "react-router-dom";

const TaskerHome = () => {
  const { profile, user } = useAuth();
  const { tasks: myTasks, loading: myTasksLoading } = useMyTasks();
  const { tasks: openTasks, loading: openTasksLoading } = useOpenTasks();
  const { wallet } = useWallet();
  const { data: recommendedTasks, isLoading: recommendedLoading } = useRecommendedTasks(user?.id);
  const { unreadCount } = useNotifications();
  const { data: analytics, isLoading: analyticsLoading } = useWalletAnalytics(user?.id, 'tasker');
  const { data: dbCategories, isLoading: categoriesLoading } = useServiceCategories();
  const { data: topEarners, isLoading: earnersLoading } = useTopEarners(5);
  const { data: invitedTasks, isLoading: invitedLoading } = useInvitedTasks(user?.id);
  const { data: monthlyStats, isLoading: monthlyStatsLoading } = useTaskerMonthlyStats(user?.id);
  const { data: recentReviews, isLoading: reviewsLoading } = useRecentReviewsReceived(user?.id, 5);
  const { data: pendingActions, isLoading: pendingActionsLoading } = usePendingTaskerActions(user?.id);
  const navigate = useNavigate();

  // Calculate stats from real data
  const activeTasks = myTasks.filter(t => ['in_progress', 'assigned', 'funded'].includes(t.status));
  const completedCount = myTasks.filter(t => t.status === 'completed').length;
  
  // Tier calculation based on completed tasks
  const getTierInfo = (completed: number) => {
    if (completed >= 100) return { name: 'Lion', emoji: '🦁', next: null, progress: 100 };
    if (completed >= 50) return { name: 'Meerkat', emoji: '🦡', next: 'Lion', progress: ((completed - 50) / 50) * 100 };
    if (completed >= 20) return { name: 'Warthog', emoji: '🐗', next: 'Meerkat', progress: ((completed - 20) / 30) * 100 };
    if (completed >= 5) return { name: 'Springbok', emoji: '🦌', next: 'Warthog', progress: ((completed - 5) / 15) * 100 };
    return { name: 'Starter', emoji: '🌱', next: 'Springbok', progress: (completed / 5) * 100 };
  };
  
  const tierInfo = getTierInfo(completedCount);
  
  // Calculate weekly earnings trend
  const weeklyEarnings = analytics?.earnings?.week || 0;
  const lastWeekEarnings = analytics?.earnings?.month ? (analytics.earnings.month - weeklyEarnings) / 3 : 0;
  const earningsTrend = lastWeekEarnings > 0 ? ((weeklyEarnings - lastWeekEarnings) / lastWeekEarnings) * 100 : 0;
  
  const stats = [
    { label: "Wallet Balance", value: wallet ? `R${wallet.balance.toFixed(0)}` : "R0", icon: DollarSign, iconBg: "bg-emerald-500/10", iconColor: "text-emerald-600" },
    { label: "Active Jobs", value: activeTasks.length.toString(), icon: Briefcase, iconBg: "bg-primary/10", iconColor: "text-primary" },
    { label: "Completed", value: completedCount.toString(), icon: CheckCircle, iconBg: "bg-blue-500/10", iconColor: "text-blue-600" },
    { label: "Rating", value: profile?.rating ? `${profile.rating.toFixed(1)}★` : "5.0★", icon: Star, iconBg: "bg-amber-500/10", iconColor: "text-amber-600" },
  ];

  const heroSlides = [
    { 
      title: "Level up to Meerkat Tier",
      subtitle: "Complete 5 more tasks to unlock priority access! 🦘",
      bgColor: "bg-gradient-to-br from-primary/90 to-primary",
      textColor: "text-primary-foreground",
      buttonText: "View Progress",
      badge: `${5 - completedCount > 0 ? 5 - completedCount : 0} Tasks Away`,
      badgeColor: "bg-primary-foreground/20 text-primary-foreground border-primary-foreground/30",
      image: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=400"
    },
    { 
      title: "Boost Your Earnings",
      subtitle: "Get verified for priority jobs and instant payouts 💰",
      bgColor: "bg-gradient-to-br from-blue-500 to-blue-600",
      textColor: "text-white",
      buttonText: "Get Verified",
      badge: profile?.kyc_status === 'verified' ? "Verified" : "Not Verified",
      badgeColor: "bg-white/20 text-white border-white/30",
      image: "https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?w=400"
    },
    { 
      title: "Top Performer 🏆",
      subtitle: profile?.rating && profile.rating >= 4.5 ? "You're a top-rated tasker!" : "Keep building your rating!",
      bgColor: "bg-gradient-to-br from-pink-500 to-rose-500",
      textColor: "text-white",
      buttonText: "View Stats",
      badge: profile?.rating ? `${profile.rating.toFixed(1)}★` : "New",
      badgeColor: "bg-yellow-400 text-pink-900 border-yellow-500",
      image: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=400"
    }
  ];

  const promos = [
    { icon: Timer, text: "Complete 3 tasks today", subtitle: "Earn a R50 bonus", iconBg: "bg-primary/10", iconColor: "text-primary" },
    { icon: Award, text: "Get KYC verified", subtitle: "Instant payouts & priority matching", iconBg: "bg-amber-500/10", iconColor: "text-amber-600" },
    { icon: Target, text: "Refer fellow taskers", subtitle: "Earn R100 per signup", iconBg: "bg-emerald-500/10", iconColor: "text-emerald-600" },
  ];

  // Profile completeness check
  const profileChecks = [
    { key: 'avatar', label: 'Profile photo', complete: !!profile?.avatar_url },
    { key: 'bio', label: 'Bio', complete: !!profile?.bio && profile.bio.length > 10 },
    { key: 'kyc', label: 'KYC verification', complete: profile?.kyc_status === 'verified' },
    { key: 'location', label: 'Location', complete: !!profile?.location },
  ];
  const completedChecks = profileChecks.filter(c => c.complete).length;
  const incompleteItems = profileChecks.filter(c => !c.complete);
  const profileCompletionPercent = Math.round((completedChecks / profileChecks.length) * 100);
  const showCompleteProfile = incompleteItems.length > 0;

  return (
    <div className="min-h-screen bg-background flex flex-col w-full sm:max-w-[375px] md:max-w-3xl sm:mx-auto pb-20">
      {/* Header with gradient */}
      <div className="bg-primary-solid px-3 md:px-6 pb-2.5 rounded-b-xl border-b border-border">
        <div className="flex items-center justify-between mb-2.5 pt-3">
          <div className="flex items-center gap-2.5">
            <button onClick={() => navigate('/profile')} className="w-9 h-9 rounded-full overflow-hidden border border-border bg-muted flex items-center justify-center">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <User className="w-5 h-5 text-muted-foreground" />
              )}
            </button>
            <div className="flex flex-col leading-tight">
              <div className="text-[15px] font-semibold text-primary-foreground">Welcome back, {profile?.first_name || 'Tasker'} {tierInfo.emoji}</div>
              <div className="text-xs text-primary-foreground/90">Ready to earn today?</div>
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
        
        {/* Search Bar - Pill shaped */}
        <button onClick={() => navigate('/discover')} className="w-full flex items-center gap-2 bg-card border border-border rounded-full px-3 py-2.5 min-h-[44px] active:bg-muted transition-colors">
          <Search className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
          <span className="text-[13px] text-muted-foreground flex-1 text-left">Search for tasks near you…</span>
          <Mic className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto overscroll-contain pb-28">
        {/* Hero Carousel with gradients */}
        <div className="px-3 pt-2.5 pb-3">
          <div className="flex gap-3 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-2">
            {heroSlides.map((slide, idx) => (
              <div
                key={idx}
                className={`snap-start shrink-0 w-[90%] rounded-2xl flex items-stretch relative overflow-hidden group shadow-lg hover:shadow-xl transition-all duration-300 active:scale-[0.98] min-h-[107px] ${slide.bgColor} ${slide.textColor}`}
              >
                {/* Text Content - Left Side */}
                <div className="flex flex-col justify-between flex-1 z-10 p-3 pr-1.5">
                  <div>
                    {slide.badge && (
                      <span className={`inline-block mb-1.5 font-bold text-[8px] px-1.5 py-0.5 border rounded ${slide.badgeColor}`}>
                        {slide.badge}
                      </span>
                    )}
                    <h3 className="text-sm font-black mb-1 leading-tight drop-shadow-sm">
                      {slide.title}
                    </h3>
                    {slide.subtitle && (
                      <p className="text-[10px] opacity-95 leading-snug">
                        {slide.subtitle}
                      </p>
                    )}
                  </div>
                  <button className="bg-white text-gray-900 hover:bg-white/90 shadow-lg w-fit font-bold mt-2 px-2.5 py-1 rounded-full text-[11px] h-auto flex items-center gap-1">
                    {slide.buttonText}
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                
                {/* Image - Right Side */}
                <div className="relative w-[45%] flex items-center justify-center overflow-hidden">
                  <img 
                    src={slide.image} 
                    alt={slide.title}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-l from-transparent via-transparent to-current opacity-40" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Stats Cards with color accents */}
        <div className="px-3 md:px-6 pb-3">
          <h2 className="text-[15px] font-semibold text-foreground mb-2.5">Your Stats</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3">
            {stats.map((stat) => (
              <button
                key={stat.label}
                className="border border-border rounded-xl bg-card p-3 flex flex-col gap-1.5 min-h-[72px] hover:scale-[0.98] active:scale-95 transition-all shadow-sm hover:shadow-md"
              >
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${stat.iconBg}`}>
                    <stat.icon className={`w-4 h-4 ${stat.iconColor}`} />
                  </div>
                  <div className="text-xs font-medium text-muted-foreground text-left">{stat.label}</div>
                </div>
                <div className="text-xl font-bold text-foreground">{stat.value}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Attention Required */}
        {(pendingActionsLoading || (pendingActions && pendingActions.total > 0)) && (
          <div className="px-3 md:px-6 pb-3 border-t border-border pt-3">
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
            {pendingActionsLoading ? (
              <Skeleton className="h-20 rounded-xl" />
            ) : pendingActions && pendingActions.total > 0 ? (
              <div className="flex flex-col gap-2">
                {pendingActions.awaitingClientReview > 0 && (
                  <button
                    onClick={() => navigate('/my-tasks?filter=awaiting_review')}
                    className="border border-amber-500/30 rounded-xl bg-amber-500/10 p-3 flex items-center gap-3 active:scale-[0.98] transition-transform"
                  >
                    <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center">
                      <Clock className="w-5 h-5 text-amber-600" />
                    </div>
                    <div className="flex-1 text-left">
                      <div className="text-sm font-semibold text-foreground">Awaiting Client Review</div>
                      <div className="text-xs text-muted-foreground">{pendingActions.awaitingClientReview} task{pendingActions.awaitingClientReview !== 1 ? 's' : ''} pending approval</div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </button>
                )}
                {pendingActions.amendmentsToRespond > 0 && (
                  <button
                    onClick={() => navigate('/my-tasks?filter=amendment_requested')}
                    className="border border-rose-500/30 rounded-xl bg-rose-500/10 p-3 flex items-center gap-3 active:scale-[0.98] transition-transform"
                  >
                    <div className="w-10 h-10 rounded-full bg-rose-500/20 flex items-center justify-center">
                      <AlertTriangle className="w-5 h-5 text-rose-600" />
                    </div>
                    <div className="flex-1 text-left">
                      <div className="text-sm font-semibold text-foreground">Amendment Requests</div>
                      <div className="text-xs text-muted-foreground">{pendingActions.amendmentsToRespond} request{pendingActions.amendmentsToRespond !== 1 ? 's' : ''} need your response</div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </button>
                )}
                {pendingActions.unreadMessages > 0 && (
                  <button
                    onClick={() => navigate('/messages')}
                    className="border border-blue-500/30 rounded-xl bg-blue-500/10 p-3 flex items-center gap-3 active:scale-[0.98] transition-transform"
                  >
                    <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
                      <MessageSquare className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="flex-1 text-left">
                      <div className="text-sm font-semibold text-foreground">Unread Messages</div>
                      <div className="text-xs text-muted-foreground">{pendingActions.unreadMessages} message{pendingActions.unreadMessages !== 1 ? 's' : ''} awaiting reply</div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </button>
                )}
              </div>
            ) : null}
          </div>
        )}

        {/* Tasks You're Invited To */}
        {(invitedLoading || (invitedTasks && invitedTasks.length > 0)) && (
          <div className="px-3 md:px-6 pb-3 border-t border-border pt-3">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-violet-500/10 flex items-center justify-center">
                  <Mail className="w-3.5 h-3.5 text-violet-600" />
                </div>
                <h2 className="text-[15px] font-bold text-foreground">You're Invited!</h2>
              </div>
              <button onClick={() => navigate('/discover?filter=invited')} className="text-xs text-primary font-semibold">View All →</button>
            </div>
            {invitedLoading ? (
              <div className="flex gap-2 overflow-x-auto scrollbar-hide">
                {[1, 2].map(i => (
                  <Skeleton key={i} className="min-w-[260px] h-[200px] rounded-xl" />
                ))}
              </div>
            ) : invitedTasks && invitedTasks.length > 0 ? (
              <div className="flex gap-2 overflow-x-auto scrollbar-hide">
                {invitedTasks.map((task: any) => (
                  <button
                    key={task.id}
                    onClick={() => navigate(`/task/${task.id}`)}
                    className="min-w-[260px] border-2 border-violet-500/50 rounded-xl bg-card flex flex-col active:scale-[0.98] transition-transform text-left overflow-hidden"
                  >
                    <div className="w-full h-[100px] overflow-hidden border-b border-border relative">
                      <img src={getCategoryImage(task.category_slug)} alt={task.title} className="w-full h-full object-cover" />
                      <div className="absolute top-2 left-1/2 -translate-x-1/2 text-[10px] font-bold px-2 py-1 rounded-full bg-gradient-to-r from-violet-500 to-purple-500 text-white flex items-center gap-1">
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
                          R{task.budget}
                        </div>
                      </div>
                      <div className="flex items-center justify-between mt-1">
                        <div className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(task.created_at).toLocaleDateString()}
                        </div>
                        <div className="text-xs font-semibold text-violet-600">Apply →</div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        )}

        {/* Top Earners This Week */}
        {(earnersLoading || (topEarners && topEarners.length > 0)) && (
          <div className="px-3 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-amber-500/10 flex items-center justify-center">
                  <Trophy className="w-3.5 h-3.5 text-amber-600" />
                </div>
                <h2 className="text-[15px] md:text-base font-bold text-foreground">Top Earners This Week</h2>
              </div>
              <button onClick={() => navigate('/leaderboard')} className="text-xs text-primary font-semibold">View All →</button>
            </div>
            <div className="flex gap-2 overflow-x-auto scrollbar-hide">
              {earnersLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="min-w-[120px] border border-border rounded-xl bg-card p-3 flex flex-col items-center gap-2">
                    <Skeleton className="w-12 h-12 rounded-full" />
                    <Skeleton className="h-3 w-16" />
                    <Skeleton className="h-4 w-12" />
                  </div>
                ))
              ) : topEarners && topEarners.length > 0 ? (
                topEarners.map((earner, idx) => {
                  const rankColors = [
                    { bg: "bg-amber-500/20 border-amber-500/30", badge: "bg-amber-500 text-white" },
                    { bg: "bg-slate-300/20 border-slate-400/30", badge: "bg-slate-400 text-white" },
                    { bg: "bg-amber-700/20 border-amber-700/30", badge: "bg-amber-700 text-white" },
                    { bg: "bg-primary/10 border-primary/20", badge: "bg-primary text-primary-foreground" },
                    { bg: "bg-primary/10 border-primary/20", badge: "bg-primary text-primary-foreground" },
                  ];
                  const colorStyle = rankColors[idx];
                  return (
                    <div
                      key={earner.user_id}
                      className={`min-w-[120px] border rounded-xl bg-card p-3 flex flex-col items-center gap-2 relative ${colorStyle.bg}`}
                    >
                      <div className={`absolute -top-2 -left-2 w-6 h-6 rounded-full ${colorStyle.badge} flex items-center justify-center text-xs font-bold shadow-sm`}>
                        {idx + 1}
                      </div>
                      <div className={`w-12 h-12 rounded-full overflow-hidden border-2 ${idx === 0 ? 'border-amber-500' : idx === 1 ? 'border-slate-400' : idx === 2 ? 'border-amber-700' : 'border-border'}`}>
                        <img
                          src={earner.avatar_url || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200"}
                          alt={earner.first_name || "Tasker"}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="text-xs font-semibold text-foreground text-center truncate w-full">
                        {earner.first_name || "Tasker"} {earner.last_name?.charAt(0) || ""}.
                      </div>
                      <div className="text-sm font-bold text-success">
                        R{earner.total_earned.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-muted-foreground">
                        {earner.completed_tasks} task{earner.completed_tasks !== 1 ? 's' : ''}
                      </div>
                    </div>
                  );
                })
              ) : null}
            </div>
          </div>
        )}

        {/* Tasks In Progress */}
        {activeTasks.length > 0 && (
          <div className="px-3 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] md:text-base font-semibold text-foreground">Tasks In Progress</h2>
              <button onClick={() => navigate('/my-tasks')} className="text-xs text-primary font-semibold">View All →</button>
            </div>
            <div className="flex gap-2 overflow-x-auto scrollbar-hide">
              {activeTasks.map((task) => (
                <button key={task.id} onClick={() => navigate(`/task/${task.id}`)} className="min-w-[260px] border border-border rounded-xl bg-card flex flex-col active:scale-[0.98] transition-transform text-left overflow-hidden">
                  <div className="w-full h-[100px] overflow-hidden border-b border-border relative">
                    <img src={getCategoryImage(task.category_slug)} alt={task.title} className="w-full h-full object-cover" />
                    <div className="absolute top-2 left-2 text-[10px] font-bold border border-primary px-2 py-1 rounded-full bg-primary text-primary-foreground">
                      🔄 In Progress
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
                        R{task.budget}
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      <div className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(task.created_at).toLocaleDateString()}
                      </div>
                      <div className="text-xs font-semibold text-primary">Details →</div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Available Tasks Near You */}
        <div className="px-3 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] md:text-base font-semibold text-foreground">Available Tasks Near You</h2>
            <button onClick={() => navigate('/discover')} className="text-xs text-primary font-semibold">View All →</button>
          </div>
          {openTasksLoading ? (
            <div className="flex gap-2">
              <Skeleton className="min-w-[260px] h-[220px] rounded-xl" />
              <Skeleton className="min-w-[260px] h-[220px] rounded-xl" />
            </div>
          ) : openTasks.length > 0 ? (
            <div className="flex gap-2 overflow-x-auto scrollbar-hide">
              {openTasks.slice(0, 5).map((task) => (
                <button key={task.id} onClick={() => navigate(`/task/${task.id}`)} className="min-w-[260px] border border-border rounded-xl bg-card flex flex-col active:scale-[0.98] transition-transform text-left overflow-hidden">
                  <div className="w-full h-[100px] overflow-hidden border-b border-border relative">
                    <img src={getCategoryImage(task.category_slug)} alt={task.title} className="w-full h-full object-cover" />
                    {task.is_urgent && (
                      <div className="absolute top-2 left-2 text-[10px] font-bold border border-destructive px-2 py-1 rounded-full bg-destructive text-destructive-foreground">
                        🔥 Urgent
                      </div>
                    )}
                  </div>
                  <div className="p-2 flex flex-col gap-2">
                    <div className="text-[13px] font-semibold text-foreground line-clamp-2">{task.title}</div>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <MapPin className="w-3 h-3" />
                      <span>{task.location || 'Remote'}</span>
                    </div>
                    <div className="flex gap-1.5 flex-wrap">
                      <div className="text-[11px] font-semibold border border-border px-2 py-1 rounded-full bg-success text-success-foreground">
                        R{task.budget}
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
                        {new Date(task.created_at).toLocaleDateString()}
                      </div>
                      <div className="text-xs font-semibold text-primary">Apply →</div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="text-sm text-muted-foreground text-center py-4">No available tasks at the moment</div>
          )}
        </div>

        {/* Low Competition - tasks with zero bids */}
        {!openTasksLoading && (() => {
          const lowCompTasks = openTasks
            .filter(task => (task.bid_count || 0) === 0)
            .slice(0, 5);
          if (lowCompTasks.length === 0) return null;
          return (
            <div className="px-3 md:px-6 pb-3 border-t border-border pt-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-success" />
                  <h2 className="text-[15px] font-semibold text-foreground">Low Competition</h2>
                </div>
              </div>
              <div className="flex gap-2 overflow-x-auto scrollbar-hide">
                {lowCompTasks.map((task) => (
                  <button key={task.id} onClick={() => navigate(`/task/${task.id}`)} className="min-w-[260px] border border-border rounded-xl bg-card flex flex-col active:scale-[0.98] transition-transform text-left overflow-hidden">
                    <div className="w-full h-[100px] overflow-hidden border-b border-border relative">
                      <img src={getCategoryImage(task.category_slug)} alt={task.title} className="w-full h-full object-cover" />
                      <div className="absolute top-2 left-2 text-[10px] font-bold border border-success/50 px-2 py-1 rounded-full bg-success/90 text-success-foreground">
                        🎯 No bids yet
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
                          R{task.budget}
                        </div>
                      </div>
                      <div className="flex items-center justify-between mt-1">
                        <div className="text-xs text-muted-foreground flex items-center gap-1">
                          <Zap className="w-3 h-3" />
                          Easy opportunity
                        </div>
                        <div className="text-xs font-semibold text-primary">Apply →</div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          );
        })()}

        {/* Recommended For You - only show if tasks with score >= 70 exist */}
        {(() => {
          const highScoreTasks = (recommendedTasks as any[] || []).filter(t => (t.matchScore || 0) >= 70).slice(0, 5);
          if (recommendedLoading) {
            return (
              <div className="px-3 md:px-6 pb-3 border-t border-border pt-3">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <h2 className="text-[15px] font-semibold text-foreground">Recommended For You</h2>
                </div>
                <div className="flex flex-col gap-2">
                  {[1, 2, 3].map(i => (
                    <Skeleton key={i} className="h-[80px] rounded-xl" />
                  ))}
                </div>
              </div>
            );
          }
          if (highScoreTasks.length === 0) return null;
          return (
            <div className="px-3 md:px-6 pb-3 border-t border-border pt-3">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-primary" />
                <h2 className="text-[15px] font-semibold text-foreground">Recommended For You</h2>
              </div>
              <div className="flex flex-col gap-2">
                {highScoreTasks.map((task) => (
                  <button key={task.id} onClick={() => navigate(`/task/${task.id}`)} className="border border-border rounded-xl bg-card p-3 flex gap-3 active:scale-[0.98] transition-transform text-left">
                    <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0">
                      <img src={getCategoryImage(task.category_slug)} alt={task.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="text-[13px] font-semibold text-foreground line-clamp-1">{task.title}</div>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                          <MapPin className="w-3 h-3" />
                          <span className="line-clamp-1">{task.location || 'Remote'}</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between mt-1">
                        <div className="text-[11px] font-semibold border border-border px-2 py-0.5 rounded-full bg-success text-success-foreground">
                          R{task.budget}
                        </div>
                        <div className="flex items-center gap-1 text-[11px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                          <Target className="w-3 h-3" />
                          {task.matchScore}% match
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          );
        })()}

        {/* Earnings Summary */}
        <div className="px-3 md:px-6 pb-3 border-t border-border pt-3">
          <h2 className="text-[15px] font-semibold text-foreground mb-2">This Week's Earnings</h2>
          <div className="border border-border rounded-xl bg-card p-3 flex items-center justify-between">
            <div className="flex flex-col gap-1">
              <div className="text-xs text-muted-foreground">Total Earned</div>
              {analyticsLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <div className="text-2xl font-bold text-foreground">R{weeklyEarnings.toLocaleString()}</div>
              )}
              {earningsTrend !== 0 && !analyticsLoading && (
                <div className={`text-xs font-semibold flex items-center gap-1 ${earningsTrend >= 0 ? 'text-success' : 'text-destructive'}`}>
                  <TrendingUp className={`w-3 h-3 ${earningsTrend < 0 ? 'rotate-180' : ''}`} />
                  {earningsTrend >= 0 ? '+' : ''}{earningsTrend.toFixed(0)}% from last week
                </div>
              )}
            </div>
            <button onClick={() => navigate('/wallet')} className="px-3 py-2 rounded-full bg-primary text-primary-foreground text-xs font-semibold">
              Withdraw
            </button>
          </div>
        </div>

        {/* Your Month at a Glance */}
        <div className="px-3 md:px-6 pb-3 border-t border-border pt-3">
          <div className="flex items-center gap-2 mb-2">
            <Calendar className="w-4 h-4 text-primary" />
            <h2 className="text-[15px] font-semibold text-foreground">Your Month at a Glance</h2>
          </div>
          {monthlyStatsLoading ? (
            <div className="grid grid-cols-2 gap-2">
              {[1, 2, 3, 4].map(i => (
                <Skeleton key={i} className="h-20 rounded-xl" />
              ))}
            </div>
          ) : monthlyStats ? (
            <div className="grid grid-cols-2 gap-2">
              <div className="border border-border rounded-xl bg-card p-3">
                <div className="text-xs text-muted-foreground mb-1">Tasks Completed</div>
                <div className="text-2xl font-bold text-foreground">{monthlyStats.tasksCompleted}</div>
              </div>
              <div className="border border-border rounded-xl bg-card p-3">
                <div className="text-xs text-muted-foreground mb-1">Total Earnings</div>
                <div className="text-2xl font-bold text-success">R{monthlyStats.earningsThisMonth.toLocaleString()}</div>
              </div>
              <div className="border border-border rounded-xl bg-card p-3">
                <div className="text-xs text-muted-foreground mb-1">Avg. Rating</div>
                <div className="text-2xl font-bold text-foreground flex items-center gap-1">
                  {monthlyStats.avgRatingReceived || '—'}
                  {monthlyStats.avgRatingReceived && <Star className="w-4 h-4 text-amber-500 fill-amber-500" />}
                </div>
              </div>
              <div className="border border-border rounded-xl bg-card p-3">
                <div className="text-xs text-muted-foreground mb-1">Reviews Received</div>
                <div className="text-2xl font-bold text-foreground">{monthlyStats.reviewsCount}</div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Tier Progress */}
        <div className="px-3 md:px-6 pb-3 border-t border-border pt-3">
          <div className="border border-border rounded-xl bg-gradient-to-br from-warning/10 to-card p-3">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-warning" />
                <span className="text-[13px] font-semibold text-foreground">Tier Progress</span>
              </div>
              <div className="text-[11px] font-bold border border-warning bg-warning text-warning-foreground px-2 py-1 rounded-full">
                {tierInfo.name} {tierInfo.emoji}
              </div>
            </div>
            <div className="h-2 bg-input rounded-full overflow-hidden border border-border mb-2">
              <div className="h-full bg-warning rounded-full transition-all duration-500" style={{ width: `${tierInfo.progress}%` }} />
            </div>
            <div className="flex items-center justify-between">
              <div className="text-xs text-muted-foreground">
                {tierInfo.next ? `${tierInfo.progress.toFixed(0)}% toward ${tierInfo.next} Tier` : 'Maximum tier reached!'}
              </div>
              <button className="text-xs font-semibold text-primary">Details →</button>
            </div>
          </div>
        </div>

        {/* Recent Reviews Received */}
        {(reviewsLoading || (recentReviews && recentReviews.length > 0)) && (
          <div className="px-3 md:px-6 pb-3 border-t border-border pt-3">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500" />
                <h2 className="text-[15px] font-semibold text-foreground">Recent Reviews</h2>
              </div>
              <button onClick={() => navigate('/reviews')} className="text-xs text-primary font-semibold">View All →</button>
            </div>
            {reviewsLoading ? (
              <div className="flex flex-col gap-2">
                {[1, 2, 3].map(i => (
                  <Skeleton key={i} className="h-20 rounded-xl" />
                ))}
              </div>
            ) : recentReviews && recentReviews.length > 0 ? (
              <div className="flex flex-col gap-2">
                {recentReviews.map((review) => (
                  <div key={review.id} className="border border-border rounded-xl bg-card p-3">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full overflow-hidden bg-muted flex-shrink-0">
                        {review.rater_avatar_url ? (
                          <img src={review.rater_avatar_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <User className="w-5 h-5 text-muted-foreground" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <div className="text-sm font-semibold text-foreground">
                            {review.rater_first_name || 'Client'} {review.rater_last_name?.charAt(0) || ''}.
                          </div>
                          <div className="flex items-center gap-0.5">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`w-3 h-3 ${i < review.rating ? 'text-amber-500 fill-amber-500' : 'text-muted-foreground'}`}
                              />
                            ))}
                          </div>
                        </div>
                        {review.task_title && (
                          <div className="text-xs text-muted-foreground mb-1 line-clamp-1">
                            For: {review.task_title}
                          </div>
                        )}
                        {review.comment && (
                          <div className="text-xs text-foreground line-clamp-2">
                            "{review.comment}"
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        )}

        {/* Complete Your Profile */}
        {showCompleteProfile && (
          <div className="px-3 md:px-6 pb-3 border-t border-border pt-3">
            <div className="border border-blue-500/30 rounded-xl bg-blue-500/10 p-4">
              <div className="flex items-center gap-2 mb-3">
                <ShieldCheck className="w-5 h-5 text-blue-600" />
                <h2 className="text-[15px] font-bold text-foreground">Complete Your Profile</h2>
                <span className="ml-auto text-xs font-bold px-2 py-0.5 rounded-full bg-blue-500 text-white">
                  {profileCompletionPercent}%
                </span>
              </div>
              <p className="text-xs text-muted-foreground mb-3">
                Complete your profile to get more visibility and earn clients' trust.
              </p>
              <div className="flex flex-col gap-2">
                {incompleteItems.map((item) => (
                  <button
                    key={item.key}
                    onClick={() => navigate('/profile-page')}
                    className="flex items-center gap-3 p-2 rounded-lg bg-background hover:bg-muted transition-colors"
                  >
                    <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                      <CheckCircle className="w-4 h-4 text-blue-600" />
                    </div>
                    <span className="text-sm font-medium text-foreground">{item.label}</span>
                    <ChevronRight className="w-4 h-4 text-muted-foreground ml-auto" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div className="px-3 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
          {promos.map((promo, idx) => (
            <button
              key={idx}
              className="border border-border rounded-xl bg-card p-3 flex items-center gap-3 hover:shadow-sm active:scale-[0.98] transition-all"
            >
              <div className={`w-10 h-10 rounded-full ${promo.iconBg} flex items-center justify-center flex-shrink-0`}>
                <promo.icon className={`w-5 h-5 ${promo.iconColor}`} />
              </div>
              <div className="flex-1 text-left">
                <div className="text-sm font-semibold text-foreground">{promo.text}</div>
                <div className="text-xs text-muted-foreground">{promo.subtitle}</div>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            </button>
          ))}
        </div>

        {/* Browse Categories */}
        <div className="px-3 md:px-6 pb-2 border-t border-border pt-3">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-[15px] md:text-base font-bold text-foreground">Browse by Category</h2>
            <button onClick={() => navigate('/discover')} className="text-xs text-primary font-semibold">View all</button>
          </div>
        </div>
        <div className="px-3 md:px-6 pb-3 grid grid-cols-3 md:grid-cols-6 gap-2 md:gap-3">
          {categoriesLoading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-[92px] border border-border rounded-xl bg-card flex flex-col items-center justify-center gap-2 p-2">
                <Skeleton className="w-10 h-10 rounded-full" />
                <Skeleton className="h-3 w-16" />
              </div>
            ))
          ) : dbCategories && dbCategories.length > 0 ? (
            dbCategories.slice(0, 6).map((cat, idx) => {
              const Icon = getCategoryIcon(cat.icon);
              const categoryColors = [
                { bg: "bg-primary/10", color: "text-primary" },
                { bg: "bg-amber-500/10", color: "text-amber-600" },
                { bg: "bg-emerald-500/10", color: "text-emerald-600" },
                { bg: "bg-blue-500/10", color: "text-blue-600" },
                { bg: "bg-rose-500/10", color: "text-rose-600" },
                { bg: "bg-violet-500/10", color: "text-violet-600" },
              ];
              const colorStyle = categoryColors[idx % categoryColors.length];
              return (
                <button
                  key={cat.id}
                  onClick={() => navigate(`/discover?category=${cat.slug}`)}
                  className="h-[92px] border border-border rounded-xl bg-card hover:shadow-md active:scale-[0.98] transition-all flex flex-col items-center justify-center gap-2 p-2"
                >
                  <div className={`w-10 h-10 rounded-full ${colorStyle.bg} flex items-center justify-center`}>
                    <Icon className={`w-5 h-5 ${colorStyle.color}`} />
                  </div>
                  <div className="text-xs font-semibold text-foreground text-center leading-tight">{cat.name}</div>
                </button>
              );
            })
          ) : (
            <div className="col-span-3 text-center py-4 text-muted-foreground text-sm">
              No categories available
            </div>
          )}
        </div>
      </div>

      <BottomNav />

      {/* Floating Action Button */}
      <button className="fixed right-4 bottom-[88px] w-12 h-12 rounded-full gradient-primary border border-border flex items-center justify-center shadow-lg active:scale-95 transition-transform z-40">
        <Plus className="w-5 h-5 text-primary-foreground" />
      </button>
    </div>
  );
};

export default TaskerHome;

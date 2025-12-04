import { Bell, Search, Mic, PlusCircle, Briefcase, Wallet, Star, Timer, ShieldCheck, Gift, Stars, Shield, IdCard, ChevronRight, Plus, MapPin, Clock, CheckCircle, Heart, Repeat, Sparkles, DollarSign, Eye, Users, HelpCircle, Lightbulb, Zap, BarChart3, Phone, FileText, CreditCard, X, Award, Quote } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { BottomNav } from "@/components/BottomNav";
import { BannerCarousel } from "@/components/BannerCarousel";
import { useServiceCategories } from "@/hooks/useServiceCategories";
import { useMyTasks } from "@/hooks/useTasks";
import { useTopTaskers } from "@/hooks/useProfile";
import { useWallet } from "@/hooks/useWallet";
import { useAuth } from "@/contexts/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";
import { getCategoryIcon } from "@/lib/iconMapping";
import { getCategoryImage } from "@/lib/categoryImages";
import { useWhatOthersCompleted, useMyCompletedTasks } from "@/hooks/useRecentlyCompletedTasks";
import { useFavoriteTaskers } from "@/hooks/useFavoriteTaskers";
import { useSeasonalSuggestions } from "@/hooks/useSeasonalSuggestions";
import { useFeaturedServices } from "@/hooks/useFeaturedServices";
import { usePriceEstimates } from "@/hooks/usePriceEstimates";
import { useRecentlyViewed } from "@/hooks/useRecentlyViewed";
import { useMonthlyStats } from "@/hooks/useMonthlyStats";
import { useDraftTasks } from "@/hooks/useDraftTasks";
import { useTopRatedInArea } from "@/hooks/useTopRatedInArea";
import { useSuccessStories } from "@/hooks/useSuccessStories";
import { formatDistanceToNow, format } from "date-fns";

const ClientHome = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { data: dbCategories, isLoading: categoriesLoading } = useServiceCategories();
  const { tasks, loading: tasksLoading } = useMyTasks();
  const { taskers, loading: taskersLoading } = useTopTaskers(3);
  const { wallet } = useWallet();
  
  // Hooks for additional sections
  const { data: othersCompleted, isLoading: othersLoading } = useWhatOthersCompleted(5);
  const { data: myCompleted, isLoading: myCompletedLoading } = useMyCompletedTasks(user?.id, 5);
  const { data: favoriteTaskers, isLoading: favoritesLoading } = useFavoriteTaskers(user?.id, 5);
  const { season, suggestions: seasonalSuggestions } = useSeasonalSuggestions();
  const { data: featuredServices, isLoading: featuredLoading } = useFeaturedServices(4);
  const { data: priceEstimates, isLoading: pricesLoading } = usePriceEstimates(5);
  const { tasks: recentlyViewed, isLoading: recentlyViewedLoading, hasViewed } = useRecentlyViewed();
  const { data: monthlyStats, isLoading: statsLoading } = useMonthlyStats(user?.id);
  const { drafts, deleteDraft, hasDrafts } = useDraftTasks();
  const { data: topRatedTaskers, isLoading: topRatedLoading } = useTopRatedInArea(profile?.location, 5);
  const { data: successStories, isLoading: storiesLoading } = useSuccessStories(4);
  
  // Check profile completeness
  const profileChecks = [
    { key: 'phone', label: 'Add phone number', icon: Phone, complete: !!profile?.phone },
    { key: 'kyc', label: 'Verify your identity', icon: IdCard, complete: profile?.kyc_status === 'verified' },
    { key: 'avatar', label: 'Add profile photo', icon: Users, complete: !!profile?.avatar_url },
  ];
  const incompleteItems = profileChecks.filter(c => !c.complete);
  const profileComplete = incompleteItems.length === 0;
  
  const seasonLabels: Record<string, string> = {
    summer: "☀️ Summer",
    autumn: "🍂 Autumn", 
    winter: "❄️ Winter",
    spring: "🌸 Spring",
  };
  
  // Filter active tasks (in progress or awaiting review)
  const activeTasks = tasks.filter(t => 
    ['in_progress', 'awaiting_review', 'assigned', 'funded'].includes(t.status)
  ).slice(0, 2);

  const quickActions = [
    { icon: PlusCircle, label: "Post a Task", description: "Get help in minutes", iconBg: "bg-primary/10", iconColor: "text-primary" },
    { icon: Briefcase, label: "My Tasks", description: "Track your jobs", iconBg: "bg-blue-500/10", iconColor: "text-blue-500" },
    { icon: Wallet, label: "Payments", description: "Manage funds safely", iconBg: "bg-success/10", iconColor: "text-success" },
    { icon: Star, label: "My Reviews", description: "Rate your taskers", iconBg: "bg-warning/10", iconColor: "text-warning" },
  ];

  const heroSlides = [
    { icon: Timer, title: "Need a hand today? Post your task in 2 minutes 🕒" },
    { icon: ShieldCheck, title: "Verified Taskers 🔒 • Safe Payments via TradeSafe Escrow" },
    { icon: Gift, title: "Refer a Friend 🎁 — Earn R50 instantly!" },
    { icon: Stars, title: "Top-Rated Pros Near You ⭐" },
  ];

  const promos = [
    { icon: Shield, text: "TradeSafe Escrow", subtitle: "Safe. Simple. Secure payments.", iconBg: "bg-primary/10", iconColor: "text-primary" },
    { icon: IdCard, text: "Get KYC Verified", subtitle: "Faster payments & priority taskers.", iconBg: "bg-success/10", iconColor: "text-success" },
    { icon: Gift, text: "Refer Friends", subtitle: "Earn R50 credits instantly!", iconBg: "bg-warning/10", iconColor: "text-warning" },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col w-full sm:max-w-[375px] md:max-w-3xl sm:mx-auto pb-20">
      {/* Header with gradient */}
      <div className="bg-primary-solid px-3 md:px-6 pb-2.5 rounded-b-xl border-b border-border">
        <div className="flex items-center justify-between mb-2.5 pt-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full overflow-hidden border border-border">
              <img src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100" alt="Profile" className="w-full h-full object-cover" />
            </div>
            <div className="flex flex-col leading-tight">
              <div className="text-[15px] font-semibold text-primary-foreground">Hi {profile?.first_name || 'there'} 👋</div>
              <div className="text-xs text-primary-foreground/90">Find skilled taskers near you.</div>
            </div>
          </div>
          <button className="relative min-w-[44px] min-h-[44px] flex items-center justify-center active:scale-95 transition-transform">
            <Bell className="w-[22px] h-[22px] text-primary-foreground" />
            <span className="absolute top-1 right-1 min-w-[14px] h-[14px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center border border-border">3</span>
          </button>
        </div>
        
        {/* Search Bar - Pill shaped */}
        <button className="w-full flex items-center gap-2 bg-card border border-border rounded-full px-3 py-2.5 min-h-[44px] active:bg-muted transition-colors">
          <Search className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
          <span className="text-[13px] text-muted-foreground flex-1 text-left">Search for electricians, cleaners, or more…</span>
          <Mic className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto overscroll-contain pb-28">
        {/* Hero Carousel with gradients */}
        <div className="px-3 pt-2.5 pb-3">
          <BannerCarousel />
        </div>

        {/* 1. Quick Actions */}
        <div className="px-3 md:px-6 pb-3">
          <h2 className="text-[15px] font-semibold text-foreground mb-2.5">Quick Actions</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3">
            {quickActions.map((action) => (
              <button
                key={action.label}
                onClick={() => {
                  if (action.label === "Post a Task") {
                    navigate("/post-task-options");
                  } else if (action.label === "My Tasks") {
                    navigate("/my-tasks");
                  } else if (action.label === "Payments") {
                    navigate("/payments");
                  } else if (action.label === "My Reviews") {
                    navigate("/reviews");
                  }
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

        {/* Complete Your Profile */}
        {user && profile && !profileComplete && (
          <div className="px-3 md:px-6 pb-3 border-t border-border pt-3">
            <div className="border border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800 rounded-xl p-3">
              <div className="flex items-center gap-2 mb-2">
                <IdCard className="w-4 h-4 text-amber-600" />
                <h2 className="text-[15px] font-semibold text-foreground">Complete Your Profile</h2>
              </div>
              <p className="text-[11px] text-muted-foreground mb-3">Get better responses from taskers by completing your profile</p>
              <div className="flex flex-col gap-2">
                {incompleteItems.map((item) => (
                  <button
                    key={item.key}
                    onClick={() => navigate('/profile')}
                    className="flex items-center gap-3 p-2 rounded-lg bg-background hover:bg-muted transition-colors"
                  >
                    <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                      <item.icon className="w-4 h-4 text-amber-600" />
                    </div>
                    <span className="text-[13px] font-medium text-foreground flex-1 text-left">{item.label}</span>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Draft Tasks */}
        {hasDrafts && (
          <div className="px-3 md:px-6 pb-3 border-t border-border pt-3">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-violet-500" />
                <h2 className="text-[15px] font-semibold text-foreground">Draft Tasks</h2>
              </div>
              <span className="text-[11px] text-muted-foreground">{drafts.length} draft{drafts.length !== 1 ? 's' : ''}</span>
            </div>
            <div className="flex gap-2 overflow-x-auto scrollbar-hide">
              {drafts.slice(0, 5).map((draft) => (
                <div
                  key={draft.id}
                  className="min-w-[200px] border border-border rounded-xl bg-card p-3 flex flex-col gap-2 relative"
                >
                  <button
                    onClick={() => deleteDraft(draft.id)}
                    className="absolute top-2 right-2 w-5 h-5 rounded-full bg-muted hover:bg-destructive/10 flex items-center justify-center"
                  >
                    <X className="w-3 h-3 text-muted-foreground hover:text-destructive" />
                  </button>
                  <div className="text-[13px] font-semibold text-foreground line-clamp-2 pr-6">{draft.title || 'Untitled Task'}</div>
                  {draft.budget && (
                    <div className="text-xs text-success font-semibold">R{draft.budget}</div>
                  )}
                  <div className="flex items-center justify-between mt-auto">
                    <span className="text-[10px] text-muted-foreground">
                      {formatDistanceToNow(new Date(draft.updated_at), { addSuffix: true })}
                    </span>
                    <button
                      onClick={() => navigate('/post-task', { state: { draft } })}
                      className="text-[11px] text-primary font-semibold"
                    >
                      Continue →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 2. Your Active Tasks */}
        <div className="px-3 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] md:text-base font-semibold text-foreground">Your Active Tasks</h2>
            <button onClick={() => navigate('/my-tasks')} className="text-xs text-primary font-semibold">View All →</button>
          </div>
          {tasksLoading ? (
            <div className="flex gap-2">
              <Skeleton className="min-w-[260px] h-[220px] rounded-xl" />
              <Skeleton className="min-w-[260px] h-[220px] rounded-xl" />
            </div>
          ) : activeTasks.length > 0 ? (
            <div className="flex gap-2 overflow-x-auto scrollbar-hide">
              {activeTasks.map((task) => (
                <button key={task.id} onClick={() => navigate(`/task/${task.id}`)} className="min-w-[260px] border border-border rounded-xl bg-card flex flex-col active:scale-[0.98] transition-transform text-left overflow-hidden">
                  <div className="w-full h-[100px] overflow-hidden border-b border-border relative">
                    <img src={getCategoryImage(task.category_slug)} alt={task.title} className="w-full h-full object-cover" />
                    <div className="absolute top-2 left-2 text-[10px] font-bold border border-primary px-2 py-1 rounded-full bg-primary text-primary-foreground capitalize">
                      🔄 {task.status.replace(/_/g, ' ')}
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
                      <div className="text-xs font-semibold text-primary">View Task →</div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="text-sm text-muted-foreground text-center py-4">No active tasks</div>
          )}
        </div>

        {/* 3. Recommended Taskers for You */}
        <div className="px-3 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] md:text-base font-bold text-foreground">Recommended Taskers for You</h2>
            <button className="text-xs text-primary font-semibold">View all</button>
          </div>
          <div className="flex gap-2 overflow-x-auto scrollbar-hide">
            {taskersLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="min-w-[144px] border border-border rounded-xl bg-card p-2 flex flex-col gap-2">
                  <Skeleton className="w-full h-24 rounded-md" />
                  <Skeleton className="h-4 w-20 mx-auto" />
                  <Skeleton className="h-3 w-24 mx-auto" />
                </div>
              ))
            ) : taskers.length > 0 ? (
              taskers.map((tasker, idx) => {
                const avatarColors = [
                  "bg-primary/20 border-primary/30",
                  "bg-amber-500/20 border-amber-500/30",
                  "bg-emerald-500/20 border-emerald-500/30",
                  "bg-blue-500/20 border-blue-500/30",
                  "bg-rose-500/20 border-rose-500/30",
                  "bg-violet-500/20 border-violet-500/30",
                ];
                const colorStyle = avatarColors[idx % avatarColors.length];
                return (
                  <button key={tasker.id} className="min-w-[164px] border border-border rounded-xl bg-card p-2.5 flex flex-col gap-2 active:scale-[0.98] transition-transform">
                    <div className="flex flex-col items-center gap-2">
                      <div className={`w-[76px] h-[76px] rounded-full ${colorStyle} flex items-center justify-center`}>
                        <div className="w-[64px] h-[64px] rounded-full overflow-hidden border-2 border-background">
                          <img src={tasker.avatar_url || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200"} alt={`${tasker.first_name}`} className="w-full h-full object-cover" />
                        </div>
                      </div>
                      <div className="text-[13px] font-semibold text-center text-foreground">{tasker.first_name} {tasker.last_name?.charAt(0)}.</div>
                      <div className="text-xs text-muted-foreground text-center leading-tight">{tasker.location || 'Tasker'}</div>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <div className="text-foreground">★ {tasker.rating?.toFixed(1) || '5.0'} ({tasker.total_reviews || 0})</div>
                      {tasker.kyc_status === 'verified' && <div className="text-[11px] border border-success bg-success text-success-foreground px-1.5 py-0.5 rounded font-semibold">✅</div>}
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="text-sm text-muted-foreground">No taskers found</div>
            )}
          </div>
        </div>

        {/* 4. Book Again (Your Recently Completed Tasks) */}
        {user && (myCompletedLoading || (myCompleted && myCompleted.length > 0)) && (
          <div className="px-3 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Repeat className="w-4 h-4 text-blue-500" />
                <h2 className="text-[15px] md:text-base font-bold text-foreground">Book Again</h2>
              </div>
              <button onClick={() => navigate('/my-tasks?status=completed')} className="text-xs text-primary font-semibold">View All</button>
            </div>
            <div className="flex gap-2 overflow-x-auto scrollbar-hide">
              {myCompletedLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="min-w-[220px] h-[100px] rounded-xl" />
                ))
              ) : (
                myCompleted?.map((task: any) => (
                  <button
                    key={task.id}
                    onClick={() => navigate('/post-task-options')}
                    className="min-w-[220px] border border-border rounded-xl bg-card p-3 flex flex-col gap-2 text-left hover:shadow-md active:scale-[0.98] transition-all"
                  >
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
                      <span className="text-xs font-semibold text-success">R{task.budget}</span>
                      <span className="text-[11px] text-primary font-semibold">Book again →</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {/* 5. Seasonal Suggestions */}
        <div className="px-3 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <h2 className="text-[15px] md:text-base font-bold text-foreground">{seasonLabels[season]} Suggestions</h2>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {seasonalSuggestions.map((suggestion) => {
              const Icon = getCategoryIcon(suggestion.icon);
              return (
                <button
                  key={suggestion.category_slug}
                  onClick={() => navigate(`/post-task-options`)}
                  className="border border-border rounded-xl bg-card p-3 flex items-center gap-3 hover:shadow-md active:scale-[0.98] transition-all"
                >
                  <div className={`w-10 h-10 rounded-full ${suggestion.color.split(" ")[0]} flex items-center justify-center flex-shrink-0`}>
                    <Icon className={`w-5 h-5 ${suggestion.color.split(" ")[1]}`} />
                  </div>
                  <div className="flex flex-col text-left">
                    <div className="text-[13px] font-semibold text-foreground">{suggestion.title}</div>
                    <div className="text-[11px] text-muted-foreground">{suggestion.description}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 6. What Others Are Getting Done */}
        {(othersLoading || (othersCompleted && othersCompleted.length > 0)) && (
          <div className="px-3 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-success" />
                <h2 className="text-[15px] md:text-base font-bold text-foreground">What Others Are Getting Done</h2>
              </div>
            </div>
            <div className="flex gap-2 overflow-x-auto scrollbar-hide">
              {othersLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="min-w-[200px] border border-border rounded-xl bg-card p-3">
                    <Skeleton className="h-4 w-32 mb-2" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                ))
              ) : (
                othersCompleted?.map((task) => (
                  <div key={task.id} className="min-w-[200px] border border-border rounded-xl bg-card p-3 flex flex-col gap-2">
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
                      <span>R{task.budget}</span>
                      <span>{formatDistanceToNow(new Date(task.completed_at), { addSuffix: true })}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Your Month at a Glance */}
        {user && (
          <div className="px-3 md:px-6 pb-3 border-t border-border pt-3">
            <div className="flex items-center gap-2 mb-2.5">
              <BarChart3 className="w-4 h-4 text-primary" />
              <h2 className="text-[15px] font-semibold text-foreground">Your {format(new Date(), 'MMMM')} at a Glance</h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {statsLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-[70px] rounded-xl" />
                ))
              ) : (
                <>
                  <div className="border border-border rounded-xl bg-card p-3 flex flex-col">
                    <div className="text-[11px] text-muted-foreground">Total Spent</div>
                    <div className="text-lg font-bold text-foreground">R{monthlyStats?.totalSpent || 0}</div>
                  </div>
                  <div className="border border-border rounded-xl bg-card p-3 flex flex-col">
                    <div className="text-[11px] text-muted-foreground">Tasks Done</div>
                    <div className="text-lg font-bold text-foreground">{monthlyStats?.tasksCompleted || 0}</div>
                  </div>
                  <div className="border border-border rounded-xl bg-card p-3 flex flex-col">
                    <div className="text-[11px] text-muted-foreground">Avg Rating</div>
                    <div className="text-lg font-bold text-foreground flex items-center gap-1">
                      {monthlyStats?.avgRatingGiven || '—'}
                      {monthlyStats?.avgRatingGiven && <Star className="w-3 h-3 text-warning fill-warning" />}
                    </div>
                  </div>
                  <div className="border border-border rounded-xl bg-card p-3 flex flex-col">
                    <div className="text-[11px] text-muted-foreground">Reviews Given</div>
                    <div className="text-lg font-bold text-foreground">{monthlyStats?.reviewsCount || 0}</div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* 7. Your Go-To Taskers */}
        {user && (favoritesLoading || (favoriteTaskers && favoriteTaskers.length > 0)) && (
          <div className="px-3 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Heart className="w-4 h-4 text-rose-500" />
                <h2 className="text-[15px] md:text-base font-bold text-foreground">Your Go-To Taskers</h2>
              </div>
            </div>
            <div className="flex gap-2 overflow-x-auto scrollbar-hide">
              {favoritesLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="min-w-[130px] border border-border rounded-xl bg-card p-3 flex flex-col items-center gap-2">
                    <Skeleton className="w-14 h-14 rounded-full" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                ))
              ) : (
                favoriteTaskers?.map((tasker) => (
                  <button
                    key={tasker.id}
                    onClick={() => navigate(`/tasker/${tasker.id}`)}
                    className="min-w-[130px] border border-border rounded-xl bg-card p-3 flex flex-col items-center gap-2 hover:shadow-md active:scale-[0.98] transition-all"
                  >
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

        {/* 8. Service Spotlight */}
        {(featuredLoading || (featuredServices && featuredServices.length > 0)) && (
          <div className="px-3 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-500" />
                <h2 className="text-[15px] md:text-base font-bold text-foreground">Service Spotlight</h2>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              {featuredLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-[80px] rounded-xl" />
                ))
              ) : (
                featuredServices?.map((service, idx) => {
                  const Icon = getCategoryIcon(service.category_icon || 'wrench');
                  const colors = [
                    "bg-primary/10 text-primary",
                    "bg-amber-500/10 text-amber-600",
                    "bg-emerald-500/10 text-emerald-600",
                    "bg-blue-500/10 text-blue-600",
                  ];
                  return (
                    <button
                      key={service.id}
                      onClick={() => navigate(`/post-task-options`)}
                      className="border border-border rounded-xl bg-card p-3 flex items-center gap-3 hover:shadow-md active:scale-[0.98] transition-all"
                    >
                      <div className={`w-10 h-10 rounded-full ${colors[idx % colors.length].split(" ")[0]} flex items-center justify-center flex-shrink-0`}>
                        <Icon className={`w-5 h-5 ${colors[idx % colors.length].split(" ")[1]}`} />
                      </div>
                      <div className="flex flex-col text-left overflow-hidden">
                        <div className="text-[13px] font-semibold text-foreground truncate">{service.name}</div>
                        <div className="text-[11px] text-muted-foreground truncate">{service.category_name}</div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* 9. Recently Viewed */}
        {hasViewed && (recentlyViewedLoading || recentlyViewed.length > 0) && (
          <div className="px-3 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-violet-500" />
                <h2 className="text-[15px] md:text-base font-bold text-foreground">Recently Viewed</h2>
              </div>
            </div>
            <div className="flex gap-2 overflow-x-auto scrollbar-hide">
              {recentlyViewedLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="min-w-[200px] h-[90px] rounded-xl" />
                ))
              ) : (
                recentlyViewed.map((task) => (
                  <button
                    key={task.id}
                    onClick={() => navigate(`/task/${task.id}`)}
                    className="min-w-[200px] border border-border rounded-xl bg-card p-3 flex flex-col gap-2 text-left hover:shadow-md active:scale-[0.98] transition-all"
                  >
                    <div className="text-[13px] font-semibold text-foreground line-clamp-2">{task.title}</div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-success">R{task.budget}</span>
                      <span className="text-[11px] text-muted-foreground capitalize">{task.status.replace(/_/g, ' ')}</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {/* 10. What Others Paid */}
        {(pricesLoading || (priceEstimates && priceEstimates.length > 0)) && (
          <div className="px-3 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-500" />
                <h2 className="text-[15px] md:text-base font-bold text-foreground">What Others Paid</h2>
              </div>
            </div>
            <div className="flex gap-2 overflow-x-auto scrollbar-hide">
              {pricesLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="min-w-[180px] h-[70px] rounded-xl" />
                ))
              ) : (
                priceEstimates?.map((estimate) => (
                  <div
                    key={estimate.id}
                    className="min-w-[180px] border border-border rounded-xl bg-card p-3 flex flex-col gap-1"
                  >
                    <div className="text-[13px] font-semibold text-foreground line-clamp-1">{estimate.title}</div>
                    <div className="text-[11px] text-muted-foreground">{estimate.subcategory_name || estimate.category_name}</div>
                    <div className="text-sm font-bold text-success">R{estimate.price}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* 11. Trusted by Your Network */}
        <div className="px-3 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-500" />
              <h2 className="text-[15px] md:text-base font-bold text-foreground">Trusted by 10,000+ Clients</h2>
            </div>
          </div>
          <div className="flex items-center gap-3 border border-border rounded-xl bg-card p-3">
            <div className="flex -space-x-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="w-8 h-8 rounded-full border-2 border-card bg-muted overflow-hidden">
                  <img 
                    src={`https://images.unsplash.com/photo-${1500000000000 + i * 100}?w=100&h=100&fit=crop`} 
                    alt="" 
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
              ))}
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star key={i} className="w-3 h-3 text-warning fill-warning" />
                ))}
                <span className="text-xs font-semibold text-foreground ml-1">4.9</span>
              </div>
              <span className="text-[11px] text-muted-foreground">Based on 5,000+ reviews</span>
            </div>
          </div>
        </div>

        {/* 12. Quick Tips */}
        <div className="px-3 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-amber-500" />
              <h2 className="text-[15px] md:text-base font-bold text-foreground">Quick Tips</h2>
            </div>
            <button className="text-xs text-primary font-semibold">Help Center</button>
          </div>
          <div className="flex gap-2 overflow-x-auto scrollbar-hide">
            {[
              { title: "Get Better Bids", tip: "Add photos and clear descriptions to attract quality taskers" },
              { title: "Safe Payments", tip: "Funds are held in escrow until you approve the work" },
              { title: "Choose Wisely", tip: "Check tasker ratings and reviews before accepting" },
            ].map((item, idx) => (
              <div
                key={idx}
                className="min-w-[200px] border border-border rounded-xl bg-card p-3 flex flex-col gap-1"
              >
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-primary" />
                  <div className="text-[13px] font-semibold text-foreground">{item.title}</div>
                </div>
                <div className="text-[11px] text-muted-foreground">{item.tip}</div>
              </div>
            ))}
          </div>
        </div>

        {/* 🌟 Top Rated in Your Area */}
        {(topRatedLoading || (topRatedTaskers && topRatedTaskers.length > 0)) && (
          <div className="px-3 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-500" />
                <h2 className="text-[15px] md:text-base font-bold text-foreground">Top Rated in Your Area</h2>
              </div>
            </div>
            <div className="flex gap-2 overflow-x-auto scrollbar-hide">
              {topRatedLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="min-w-[160px] border border-border rounded-xl bg-card p-3 flex flex-col gap-2">
                    <Skeleton className="w-14 h-14 rounded-full mx-auto" />
                    <Skeleton className="h-4 w-20 mx-auto" />
                    <Skeleton className="h-3 w-24 mx-auto" />
                  </div>
                ))
              ) : (
                topRatedTaskers?.map((tasker, idx) => {
                  const avatarColors = [
                    "ring-amber-400",
                    "ring-primary",
                    "ring-emerald-400",
                    "ring-blue-400",
                    "ring-rose-400",
                  ];
                  return (
                    <button
                      key={tasker.user_id}
                      onClick={() => navigate(`/tasker/${tasker.user_id}`)}
                      className="min-w-[160px] border border-border rounded-xl bg-card p-3 flex flex-col items-center gap-2 hover:shadow-md active:scale-[0.98] transition-all"
                    >
                      <div className={`relative w-14 h-14 rounded-full ring-2 ${avatarColors[idx % avatarColors.length]} overflow-hidden`}>
                        <img
                          src={tasker.avatar_url || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200"}
                          alt={tasker.first_name || 'Tasker'}
                          className="w-full h-full object-cover"
                        />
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

        {/* 🌟 Success Stories */}
        {(storiesLoading || (successStories && successStories.length > 0)) && (
          <div className="px-3 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Quote className="w-4 h-4 text-violet-500" />
                <h2 className="text-[15px] md:text-base font-bold text-foreground">Success Stories</h2>
              </div>
            </div>
            <div className="flex gap-2 overflow-x-auto scrollbar-hide">
              {storiesLoading ? (
                Array.from({ length: 2 }).map((_, i) => (
                  <div key={i} className="min-w-[280px] border border-border rounded-xl bg-card p-3">
                    <Skeleton className="h-4 w-full mb-2" />
                    <Skeleton className="h-3 w-3/4 mb-3" />
                    <div className="flex items-center gap-2">
                      <Skeleton className="w-8 h-8 rounded-full" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                  </div>
                ))
              ) : (
                successStories?.map((story) => (
                  <div
                    key={story.id}
                    className="min-w-[280px] border border-border rounded-xl bg-card p-3 flex flex-col gap-2"
                  >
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
                          <img
                            src={story.client_avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100"}
                            alt={story.client_first_name || 'Client'}
                            className="w-full h-full object-cover"
                          />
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

        {/* Categories */}
        <div className="px-3 md:px-6 pb-2 border-t border-border pt-3">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-[15px] md:text-base font-bold text-foreground">Suggested Categories</h2>
            <button className="text-xs text-primary font-semibold">View all</button>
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
          ) : dbCategories.length > 0 ? (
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

        {/* Promos */}
        <div className="px-3 md:px-6 pb-3 flex flex-col gap-2 border-t border-border pt-3">
          {promos.map((promo, idx) => (
            <button
              key={idx}
              className="border border-border rounded-xl bg-card p-3 flex items-center gap-3 min-h-[60px] active:scale-[0.98] transition-all hover:shadow-md"
            >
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

      <BottomNav />

      {/* Floating Action Button */}
      <button className="fixed right-4 bottom-[88px] w-12 h-12 rounded-full gradient-primary border border-border flex items-center justify-center shadow-lg active:scale-95 transition-transform z-40">
        <Plus className="w-5 h-5 text-primary-foreground" />
      </button>
    </div>
  );
};

export default ClientHome;

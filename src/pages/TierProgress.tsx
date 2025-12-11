import { ArrowLeft, Trophy, Star, CheckCircle, TrendingUp, Award, Target, Zap, Percent, AlertTriangle, Clock, MessageSquare } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useTradeSafeMonthlyEarnings } from "@/hooks/useTradeSafeMonthlyEarnings";
import { useProfile } from "@/hooks/useProfile";
import { BottomNav } from "@/components/BottomNav";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { TierBadge } from "@/components/TierBadge";

type TierKey = "buffalo" | "rhino" | "leopard" | "elephant" | "lion";

const tierThresholds: Record<TierKey, {
  earnings: number;
  maxEarnings: number;
  label: string;
  emoji: string;
  theme: string;
  fee: number;
  completionRate: number;
  rating: number;
  maxStrikes: number;
  next: TierKey | null;
  benefits: string[];
}> = {
  buffalo: { 
    earnings: 0, 
    maxEarnings: 5000,
    label: "Buffalo", 
    emoji: "🐃",
    theme: "Entry Level",
    fee: 14,
    completionRate: 80,
    rating: 4.3,
    maxStrikes: 2,
    next: "rhino",
    benefits: [
      "Access to all open tasks",
      "Basic profile visibility",
      "Standard support",
      "14% platform fee"
    ]
  },
  rhino: { 
    earnings: 5000, 
    maxEarnings: 15000,
    label: "Rhino", 
    emoji: "🦏",
    theme: "Rising Star",
    fee: 12,
    completionRate: 85,
    rating: 4.4,
    maxStrikes: 2,
    next: "leopard",
    benefits: [
      "Priority in search results",
      "Rhino badge on profile",
      "Access to urgent tasks first",
      "12% platform fee (2% savings)"
    ]
  },
  leopard: { 
    earnings: 15000, 
    maxEarnings: 35000,
    label: "Leopard", 
    emoji: "🐆",
    theme: "Established Pro",
    fee: 10,
    completionRate: 88,
    rating: 4.5,
    maxStrikes: 1,
    next: "elephant",
    benefits: [
      "Higher visibility to clients",
      "Leopard badge on profile",
      "Early access to new features",
      "10% platform fee (4% savings)",
      "Priority support"
    ]
  },
  elephant: { 
    earnings: 35000, 
    maxEarnings: 75000,
    label: "Elephant", 
    emoji: "🐘",
    theme: "Expert",
    fee: 8,
    completionRate: 90,
    rating: 4.6,
    maxStrikes: 0,
    next: "lion",
    benefits: [
      "Top search placement",
      "Elephant badge on profile",
      "Exclusive task invitations",
      "8% platform fee (6% savings)",
      "VIP support line",
      "Featured in recommendations"
    ]
  },
  lion: { 
    earnings: 75000, 
    maxEarnings: Infinity,
    label: "Lion", 
    emoji: "🦁",
    theme: "Elite",
    fee: 6,
    completionRate: 92,
    rating: 4.7,
    maxStrikes: 0,
    next: null,
    benefits: [
      "Elite Lion status badge",
      "Highest search priority",
      "VIP dedicated support",
      "6% platform fee (8% savings)",
      "Featured tasker spotlight",
      "Exclusive Lion community access",
      "Zero tolerance strike policy maintained"
    ]
  },
};

const tierOrder: TierKey[] = ["buffalo", "rhino", "leopard", "elephant", "lion"];

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: 'ZAR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

const TierProgressPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { profile } = useProfile(user?.id);
  
  // For now, calculate total earnings - in real app this would come from a dedicated hook
  // Using monthly earnings as a proxy for demo purposes
  const { monthlyEarnings = 0, loading: isLoading } = useTradeSafeMonthlyEarnings();
  
  // Mock total earnings - in production this should be fetched from the database
  // For demo, multiply monthly by 6 to simulate total lifetime earnings
  const totalEarnings = monthlyEarnings * 6;
  
  const getCurrentTier = (earnings: number): TierKey => {
    for (let i = tierOrder.length - 1; i >= 0; i--) {
      if (earnings >= tierThresholds[tierOrder[i]].earnings) {
        return tierOrder[i];
      }
    }
    return "buffalo";
  };
  
  const currentTierKey = getCurrentTier(totalEarnings);
  const currentTierIndex = tierOrder.indexOf(currentTierKey);
  const currentTier = tierThresholds[currentTierKey];
  const nextTierKey = currentTier.next;
  const nextTier = nextTierKey ? tierThresholds[nextTierKey] : null;
  
  const progressToNext = nextTier 
    ? ((totalEarnings - currentTier.earnings) / (nextTier.earnings - currentTier.earnings)) * 100
    : 100;
  
  const earningsToNextTier = nextTier ? nextTier.earnings - totalEarnings : 0;
  
  // Mock stats - in production these would come from user metrics
  const userRating = profile?.rating ?? 4.5;
  const completionRate = 88;
  const responseRate = 92;

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-card border-b border-border px-3 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-1">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <h1 className="text-lg font-semibold text-foreground">Big Five Journey</h1>
      </div>

      <div className="px-3 md:px-6 py-4 space-y-4">
        {/* Current Tier Card */}
        <Card className="p-4 bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
          <div className="flex items-center gap-4">
            <div className="text-5xl">{currentTier.emoji}</div>
            <div className="flex-1">
              <div className="text-sm text-muted-foreground">{currentTier.theme}</div>
              <div className="text-2xl font-bold text-foreground">{currentTier.label}</div>
              <div className="text-sm text-muted-foreground mt-1">
                {isLoading ? "..." : formatCurrency(totalEarnings)} earned
              </div>
            </div>
            <TierBadge tier={currentTierKey} showLabel={false} size="lg" />
          </div>
          
          {nextTier && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-muted-foreground">Progress to {nextTier.label}</span>
                <span className="font-semibold text-foreground">
                  {isLoading ? "..." : formatCurrency(earningsToNextTier)} to go
                </span>
              </div>
              <Progress value={Math.min(progressToNext, 100)} className="h-2" />
              <div className="flex items-center justify-between text-xs text-muted-foreground mt-1">
                <span>{formatCurrency(currentTier.earnings)}</span>
                <span>{formatCurrency(nextTier.earnings)}</span>
              </div>
            </div>
          )}
        </Card>

        {/* Platform Fee Savings */}
        <Card className="p-4 bg-success/5 border-success/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-success/20 flex items-center justify-center">
              <Percent className="w-5 h-5 text-success" />
            </div>
            <div className="flex-1">
              <div className="text-sm text-muted-foreground">Your Platform Fee</div>
              <div className="text-xl font-bold text-foreground">{currentTier.fee}%</div>
            </div>
            {currentTierKey !== "buffalo" && (
              <div className="text-right">
                <div className="text-xs text-muted-foreground">Savings</div>
                <div className="text-sm font-semibold text-success">
                  {14 - currentTier.fee}% less
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* Current Tier Benefits */}
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <Star className="w-5 h-5 text-amber-500" />
            <h2 className="text-base font-semibold text-foreground">Your {currentTier.label} Benefits</h2>
          </div>
          <div className="space-y-2">
            {currentTier.benefits.map((benefit, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-success flex-shrink-0" />
                <span className="text-sm text-foreground">{benefit}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Requirements for Next Tier */}
        {nextTier && (
          <Card className="p-4 border-dashed">
            <div className="flex items-center gap-2 mb-3">
              <Target className="w-5 h-5 text-primary" />
              <h2 className="text-base font-semibold text-foreground">Requirements for {nextTier.label}</h2>
              <span className="text-2xl ml-auto">{nextTier.emoji}</span>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-muted/30">
                <div className="flex items-center gap-2 mb-1">
                  <TrendingUp className="w-4 h-4 text-primary" />
                  <span className="text-xs font-medium text-foreground">Total Earnings</span>
                </div>
                <div className="text-sm font-semibold text-foreground">{formatCurrency(nextTier.earnings)}</div>
                <div className="text-xs text-muted-foreground">
                  {isLoading ? "..." : `${formatCurrency(totalEarnings)} / ${formatCurrency(nextTier.earnings)}`}
                </div>
              </div>
              
              <div className="p-3 rounded-xl bg-muted/30">
                <div className="flex items-center gap-2 mb-1">
                  <CheckCircle className={`w-4 h-4 ${completionRate >= nextTier.completionRate ? 'text-success' : 'text-muted-foreground'}`} />
                  <span className="text-xs font-medium text-foreground">Completion Rate</span>
                </div>
                <div className="text-sm font-semibold text-foreground">≥{nextTier.completionRate}%</div>
                <div className="text-xs text-muted-foreground">
                  Currently: {completionRate}%
                </div>
              </div>
              
              <div className="p-3 rounded-xl bg-muted/30">
                <div className="flex items-center gap-2 mb-1">
                  <Star className={`w-4 h-4 ${userRating >= nextTier.rating ? 'text-success' : 'text-muted-foreground'}`} />
                  <span className="text-xs font-medium text-foreground">Rating</span>
                </div>
                <div className="text-sm font-semibold text-foreground">≥{nextTier.rating}★</div>
                <div className="text-xs text-muted-foreground">
                  Currently: {userRating.toFixed(1)}★
                </div>
              </div>
              
              <div className="p-3 rounded-xl bg-muted/30">
                <div className="flex items-center gap-2 mb-1">
                  <AlertTriangle className="w-4 h-4 text-warning" />
                  <span className="text-xs font-medium text-foreground">Max Strikes</span>
                </div>
                <div className="text-sm font-semibold text-foreground">{nextTier.maxStrikes}</div>
                <div className="text-xs text-muted-foreground">
                  {nextTier.maxStrikes === 0 ? "Zero tolerance" : `Up to ${nextTier.maxStrikes} allowed`}
                </div>
              </div>
            </div>
            
            {/* Next Tier Benefits Preview */}
            <div className="mt-4 pt-4 border-t border-border">
              <div className="text-xs font-medium text-muted-foreground mb-2">Unlock these benefits:</div>
              <div className="space-y-1.5">
                {nextTier.benefits.slice(0, 3).map((benefit, idx) => (
                  <div key={idx} className="flex items-center gap-2 opacity-70">
                    <Zap className="w-3 h-3 text-primary flex-shrink-0" />
                    <span className="text-xs text-muted-foreground">{benefit}</span>
                  </div>
                ))}
                {nextTier.benefits.length > 3 && (
                  <div className="text-xs text-primary">+{nextTier.benefits.length - 3} more benefits</div>
                )}
              </div>
            </div>
          </Card>
        )}

        {/* Lion Achievement */}
        {!nextTier && (
          <Card className="p-4 bg-gradient-to-br from-amber-500/10 to-amber-600/5 border-amber-500/20">
            <div className="text-center py-4">
              <div className="text-5xl mb-3">🏆</div>
              <p className="font-bold text-lg text-foreground mb-1">Elite Status Achieved!</p>
              <p className="text-sm text-muted-foreground">
                You've reached Lion tier - the highest rank in the Big Five Journey!
              </p>
            </div>
          </Card>
        )}

        {/* All Tiers */}
        <div className="pt-2">
          <h2 className="text-base font-semibold text-foreground mb-3 flex items-center gap-2">
            <Award className="w-5 h-5 text-primary" />
            Big Five Tiers
          </h2>
          <div className="space-y-3">
            {tierOrder.map((tierKey, idx) => {
              const tier = tierThresholds[tierKey];
              const isCurrentTier = tierKey === currentTierKey;
              const isUnlocked = idx <= currentTierIndex;
              
              return (
                <Card 
                  key={tierKey} 
                  className={`p-3 transition-all ${isCurrentTier ? 'border-primary border-2 bg-card' : isUnlocked ? 'bg-card' : 'bg-muted/30 opacity-60'}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="text-3xl">{tier.emoji}</div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground">{tier.label}</span>
                        {isCurrentTier && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary text-primary-foreground font-medium">
                            Current
                          </span>
                        )}
                        {isUnlocked && !isCurrentTier && (
                          <CheckCircle className="w-4 h-4 text-success" />
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {tier.theme} • {tier.fee}% fee
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold text-foreground">
                        {tier.next ? formatCurrency(tier.earnings) : formatCurrency(tier.earnings) + "+"}
                      </div>
                      <div className="text-xs text-muted-foreground">{tier.benefits.length} benefits</div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Tips Section */}
        <Card className="p-4 bg-primary/5 border-primary/20">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            <h3 className="font-semibold text-foreground">Tips to Level Up</h3>
          </div>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <span className="text-primary">•</span>
              Complete more tasks to increase your total earnings
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary">•</span>
              Maintain high completion rates by finishing every job
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary">•</span>
              Deliver quality work to keep your ratings high
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary">•</span>
              Avoid disputes and strikes at all costs
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary">•</span>
              Respond quickly to messages and task invitations
            </li>
          </ul>
        </Card>
      </div>

      <BottomNav />
    </div>
  );
};

export default TierProgressPage;
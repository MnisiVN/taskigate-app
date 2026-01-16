import { ArrowLeft, Trophy, Star, CheckCircle, TrendingUp, Award, Target, Zap, Percent, AlertTriangle, Clock, MessageCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useTradeSafe90DayEarnings } from "@/hooks/useTradeSafe90DayEarnings";
import { useTaskerMetricsForTier } from "@/hooks/useTaskerMetricsForTier";
import { useProfile } from "@/hooks/useProfile";
import { BottomNav } from "@/components/BottomNav";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { TierBadge } from "@/components/TierBadge";
import { tierThresholds, tierOrder, getTierFromEarnings, getTierProgress, calculateEffectiveTier, type TierKey, type TierRequirements } from "@/lib/tierUtils";
import { formatCurrency } from "@/lib/utils";

// Extended tier info with UI-specific properties
const tierUIConfig: Record<TierKey, {
  theme: string;
  next: TierKey | null;
  benefits: string[];
}> = {
  buffalo: { 
    theme: "Entry Level",
    next: "rhino",
    benefits: [
      "Access to all open tasks",
      "Basic profile visibility",
      "Standard support",
      "14% platform fee"
    ]
  },
  rhino: { 
    theme: "Rising Star",
    next: "leopard",
    benefits: [
      "Priority in search results",
      "Rhino badge on profile",
      "Access to urgent tasks first",
      "12% platform fee (2% savings)"
    ]
  },
  leopard: { 
    theme: "Established Pro",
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
    theme: "Expert",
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
    theme: "Elite",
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

const TierProgressPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { profile } = useProfile(user?.id);
  
  // Use real 90-day TradeSafe earnings
  const { data: earnings90Days = 0, isLoading: earningsLoading } = useTradeSafe90DayEarnings(user?.id);
  
  // Fetch real tasker metrics for tier requirements
  const { data: taskerMetrics, isLoading: metricsLoading } = useTaskerMetricsForTier(user?.id);
  
  const isLoading = earningsLoading || metricsLoading;
  
  // Build requirements object
  const requirements: TierRequirements = {
    earnings90Days,
    completionRate: taskerMetrics?.completionRate ?? 100,
    rating: taskerMetrics?.rating ?? (profile?.rating ?? 5.0),
    strikes: taskerMetrics?.strikes ?? 0,
  };
  
  // Calculate effective tier with all requirements
  const tierEligibility = calculateEffectiveTier(requirements);
  const { progress: progressToNext, currentTier: earningsTierKey, nextTier: nextTierKey, earningsToNext } = getTierProgress(earnings90Days);
  
  // Use effective tier for display
  const currentTierKey = tierEligibility.effectiveTier;
  const currentTierIndex = tierOrder.indexOf(currentTierKey);
  const currentTier = tierThresholds[currentTierKey];
  const currentTierUI = tierUIConfig[currentTierKey];
  const nextTier = nextTierKey ? tierThresholds[nextTierKey] : null;
  const nextTierUI = nextTierKey ? tierUIConfig[nextTierKey] : null;
  
  // Real stats from fetched data
  const userRating = requirements.rating;
  const completionRate = requirements.completionRate;
  const strikes = requirements.strikes;

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-primary text-primary-foreground h-14 px-3 flex items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          onClick={() => navigate(-1)}
          className="h-10 w-10 border-primary-foreground/30 bg-primary/20 text-primary-foreground hover:bg-primary/40"
        >
          <ArrowLeft className="h-6 w-6" />
        </Button>
        <h1 className="text-lg font-semibold">Big Five Journey</h1>
      </div>

      <div className="px-3 md:px-6 py-4 space-y-4">
        {/* 90-Day Notice */}
        <Card className="p-3 bg-muted/50 border-muted">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="w-4 h-4" />
            <span>Tier based on last 90 days of earnings + performance</span>
          </div>
        </Card>

        {/* Tier Blocked Warning */}
        {!tierEligibility.meetsAllRequirements && tierEligibility.blockedBy.length > 0 && (
          <Card className="p-3 bg-warning/10 border-warning/30">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-warning mt-0.5 flex-shrink-0" />
              <div>
                <div className="text-sm font-medium text-foreground">
                  You have the earnings for {tierThresholds[tierEligibility.earningsTier].label}, but you're at {currentTier.label}
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  Blocked by: {tierEligibility.blockedBy.join(", ")}
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* Current Tier Card */}
        <Card className="p-4 bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
          <div className="flex items-center gap-4">
            <div className="text-5xl">{currentTier.emoji}</div>
            <div className="flex-1">
              <div className="text-sm text-muted-foreground">{currentTierUI.theme}</div>
              <div className="text-2xl font-bold text-foreground">{currentTier.label}</div>
              <div className="text-sm text-muted-foreground mt-1">
                {isLoading ? "..." : formatCurrency(earnings90Days)} earned (90 days)
              </div>
            </div>
            <TierBadge tier={currentTierKey} showLabel={false} size="lg" />
          </div>
          
          {nextTier && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-muted-foreground">Progress to {nextTier.label}</span>
                <span className="font-semibold text-foreground">
                  {isLoading ? "..." : formatCurrency(earningsToNext)} to go
                </span>
              </div>
              <Progress value={Math.min(progressToNext, 100)} className="h-2" />
              <div className="flex items-center justify-between text-xs text-muted-foreground mt-1">
                <span>{formatCurrency(currentTier.minEarnings)}</span>
                <span>{formatCurrency(nextTier.minEarnings)}</span>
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
            {currentTierUI.benefits.map((benefit, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-success flex-shrink-0" />
                <span className="text-sm text-foreground">{benefit}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Requirements for Next Tier */}
        {nextTier && nextTierUI && (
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
                  <span className="text-xs font-medium text-foreground">90-Day Earnings</span>
                </div>
                <div className="text-sm font-semibold text-foreground">{formatCurrency(nextTier.minEarnings)}</div>
                <div className="text-xs text-muted-foreground">
                  {isLoading ? "..." : `${formatCurrency(earnings90Days)} / ${formatCurrency(nextTier.minEarnings)}`}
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
                  <AlertTriangle className={`w-4 h-4 ${strikes <= nextTier.maxStrikes ? 'text-success' : 'text-destructive'}`} />
                  <span className="text-xs font-medium text-foreground">Max Strikes</span>
                </div>
                <div className="text-sm font-semibold text-foreground">{nextTier.maxStrikes}</div>
                <div className="text-xs text-muted-foreground">
                  Currently: {strikes} {strikes <= nextTier.maxStrikes ? '✓' : '✗'}
                </div>
              </div>
            </div>
            
            {/* Next Tier Benefits Preview */}
            <div className="mt-4 pt-4 border-t border-border">
              <div className="text-xs font-medium text-muted-foreground mb-2">Unlock these benefits:</div>
              <div className="space-y-1.5">
                {nextTierUI.benefits.slice(0, 3).map((benefit, idx) => (
                  <div key={idx} className="flex items-center gap-2 opacity-70">
                    <Zap className="w-3 h-3 text-primary flex-shrink-0" />
                    <span className="text-xs text-muted-foreground">{benefit}</span>
                  </div>
                ))}
                {nextTierUI.benefits.length > 3 && (
                  <div className="text-xs text-primary">+{nextTierUI.benefits.length - 3} more benefits</div>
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
              const tierUI = tierUIConfig[tierKey];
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
                        {tierUI.theme} • {tier.fee}% fee
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold text-foreground">
                        {tierUI.next ? formatCurrency(tier.minEarnings) : formatCurrency(tier.minEarnings) + "+"}
                      </div>
                      <div className="text-xs text-muted-foreground">{tierUI.benefits.length} benefits</div>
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
              Complete more tasks to increase your 90-day earnings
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
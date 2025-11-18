import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { TierBadge } from "@/components/TierBadge";
import { Award, Target, Star, Clock, CheckCircle2, TrendingUp } from "lucide-react";

interface TierProgressProps {
  currentTier: "buffalo" | "rhino" | "leopard" | "elephant" | "lion";
  totalEarnings: number;
  completedTasks: number;
  completionRate: number;
  responseRate: number;
}

const tierThresholds = {
  buffalo: { 
    earnings: 0, 
    maxEarnings: 5000,
    label: "Buffalo", 
    theme: "Entry",
    fee: 14,
    completionRate: 80,
    rating: 4.3,
    maxStrikes: 2,
    next: "rhino" 
  },
  rhino: { 
    earnings: 5000, 
    maxEarnings: 15000,
    label: "Rhino", 
    theme: "Rising",
    fee: 12,
    completionRate: 85,
    rating: 4.4,
    maxStrikes: 2,
    next: "leopard" 
  },
  leopard: { 
    earnings: 15000, 
    maxEarnings: 35000,
    label: "Leopard", 
    theme: "Established",
    fee: 10,
    completionRate: 88,
    rating: 4.5,
    maxStrikes: 1,
    next: "elephant" 
  },
  elephant: { 
    earnings: 35000, 
    maxEarnings: 75000,
    label: "Elephant", 
    theme: "Pro",
    fee: 8,
    completionRate: 90,
    rating: 4.6,
    maxStrikes: 0,
    next: "lion" 
  },
  lion: { 
    earnings: 75000, 
    maxEarnings: Infinity,
    label: "Lion", 
    theme: "Elite",
    fee: 6,
    completionRate: 92,
    rating: 4.7,
    maxStrikes: 0,
    next: null 
  },
};

export const TierProgress = ({
  currentTier,
  totalEarnings,
  completedTasks,
  completionRate,
  responseRate,
}: TierProgressProps) => {
  const current = tierThresholds[currentTier];
  const nextTier = current.next ? tierThresholds[current.next as keyof typeof tierThresholds] : null;

  const earningsProgress = nextTier 
    ? ((totalEarnings - current.earnings) / (nextTier.earnings - current.earnings)) * 100
    : 100;

  const meetsCompletionRate = completionRate >= current.completionRate;
  const meetsRating = false; // Would need actual rating from props
  const meetsStrikes = true; // Would need actual strikes from props

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-ZA', {
      style: 'currency',
      currency: 'ZAR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const allTiers = ['buffalo', 'rhino', 'leopard', 'elephant', 'lion'] as const;
  const currentTierIndex = allTiers.indexOf(currentTier);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg">Big Five Journey</CardTitle>
          </div>
          <TierBadge tier={currentTier} size="sm" />
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* All Tiers Progress */}
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            {allTiers.map((tier, index) => {
              const tierInfo = tierThresholds[tier];
              const isCompleted = index < currentTierIndex;
              const isCurrent = index === currentTierIndex;
              const isNext = index === currentTierIndex + 1;
              
              return (
                <div key={tier} className="flex flex-col items-center flex-1">
                  <div className={`
                    w-8 h-8 rounded-full flex items-center justify-center text-sm mb-1 transition-all
                    ${isCompleted ? 'bg-primary text-primary-foreground' : ''}
                    ${isCurrent ? 'bg-primary text-primary-foreground ring-4 ring-primary/20' : ''}
                    ${!isCompleted && !isCurrent ? 'bg-muted text-muted-foreground' : ''}
                  `}>
                    {tierInfo.label.charAt(0)}
                  </div>
                  <span className={`text-xs font-medium ${isCurrent ? 'text-foreground' : 'text-muted-foreground'}`}>
                    {tierInfo.label}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {tierInfo.fee}%
                  </span>
                </div>
              );
            })}
          </div>
          
          {/* Connection Lines */}
          <div className="relative h-1 bg-muted rounded-full -mt-14 mb-8">
            <div 
              className="absolute top-0 left-0 h-full bg-primary rounded-full transition-all duration-500"
              style={{ width: `${(currentTierIndex / (allTiers.length - 1)) * 100}%` }}
            />
          </div>
        </div>

        {/* Progress to Next Tier */}
        {nextTier ? (
          <div className="space-y-4">
            <div className="bg-muted/50 p-4 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Progress to {nextTier.label}</span>
                <span className="text-sm font-bold text-primary">{Math.min(earningsProgress, 100).toFixed(0)}%</span>
              </div>
              <Progress value={Math.min(earningsProgress, 100)} className="h-2 mb-2" />
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{formatCurrency(totalEarnings)}</span>
                <span className="flex items-center gap-1">
                  <TrendingUp className="h-3 w-3" />
                  {formatCurrency(nextTier.earnings - totalEarnings)} to go
                </span>
              </div>
            </div>

            {/* Requirements */}
            <div>
              <h4 className="text-sm font-semibold mb-3">Requirements for {nextTier.label}</h4>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-start gap-2 p-2 rounded-md bg-muted/30">
                  <CheckCircle2 className={`h-4 w-4 mt-0.5 ${meetsCompletionRate ? 'text-primary' : 'text-muted-foreground'}`} />
                  <div>
                    <p className="text-xs font-medium">Completion</p>
                    <p className="text-xs text-muted-foreground">{completionRate.toFixed(1)}% / {nextTier.completionRate}%</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-2 p-2 rounded-md bg-muted/30">
                  <Star className="h-4 w-4 mt-0.5 text-muted-foreground" />
                  <div>
                    <p className="text-xs font-medium">Rating</p>
                    <p className="text-xs text-muted-foreground">≥ {nextTier.rating}★</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-2 p-2 rounded-md bg-muted/30">
                  <Clock className="h-4 w-4 mt-0.5 text-muted-foreground" />
                  <div>
                    <p className="text-xs font-medium">Response</p>
                    <p className="text-xs text-muted-foreground">{responseRate.toFixed(1)}%</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-2 p-2 rounded-md bg-muted/30">
                  <Target className={`h-4 w-4 mt-0.5 ${meetsStrikes ? 'text-primary' : 'text-muted-foreground'}`} />
                  <div>
                    <p className="text-xs font-medium">Strikes</p>
                    <p className="text-xs text-muted-foreground">Max: {nextTier.maxStrikes}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-4 bg-muted/50 rounded-lg">
            <div className="text-3xl mb-2">🏆</div>
            <p className="font-semibold mb-1">Elite Status Achieved!</p>
            <p className="text-sm text-muted-foreground">
              You've reached Lion tier - the highest rank!
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

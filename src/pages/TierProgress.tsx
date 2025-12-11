import { ArrowLeft, Trophy, Star, CheckCircle, TrendingUp, Award, Target, Zap } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useMyTasks } from "@/hooks/useTasks";
import { BottomNav } from "@/components/BottomNav";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

const tiers = [
  {
    name: 'Starter',
    emoji: '🌱',
    threshold: 0,
    nextThreshold: 5,
    color: 'bg-gray-500',
    borderColor: 'border-gray-500',
    benefits: ['Access to open tasks', 'Basic profile visibility', 'Standard support']
  },
  {
    name: 'Springbok',
    emoji: '🦌',
    threshold: 5,
    nextThreshold: 20,
    color: 'bg-green-500',
    borderColor: 'border-green-500',
    benefits: ['Priority in search results', 'Springbok badge on profile', 'Access to urgent tasks']
  },
  {
    name: 'Warthog',
    emoji: '🐗',
    threshold: 20,
    nextThreshold: 50,
    color: 'bg-amber-500',
    borderColor: 'border-amber-500',
    benefits: ['Higher visibility to clients', 'Warthog badge on profile', 'Early access to new features', 'Reduced platform fees']
  },
  {
    name: 'Meerkat',
    emoji: '🦡',
    threshold: 50,
    nextThreshold: 100,
    color: 'bg-purple-500',
    borderColor: 'border-purple-500',
    benefits: ['Top search placement', 'Meerkat badge on profile', 'Priority support', 'Exclusive task invitations', 'Lower platform fees']
  },
  {
    name: 'Lion',
    emoji: '🦁',
    threshold: 100,
    nextThreshold: null,
    color: 'bg-amber-600',
    borderColor: 'border-amber-600',
    benefits: ['Elite status badge', 'Highest search priority', 'VIP support', 'Lowest platform fees', 'Featured tasker spotlight', 'Exclusive Lion community']
  }
];

const TierProgress = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { tasks } = useMyTasks();
  
  const completedCount = tasks.filter(t => t.status === 'completed').length;
  
  const getCurrentTier = () => {
    for (let i = tiers.length - 1; i >= 0; i--) {
      if (completedCount >= tiers[i].threshold) {
        return i;
      }
    }
    return 0;
  };
  
  const currentTierIndex = getCurrentTier();
  const currentTier = tiers[currentTierIndex];
  const nextTier = currentTierIndex < tiers.length - 1 ? tiers[currentTierIndex + 1] : null;
  
  const progressToNext = nextTier 
    ? ((completedCount - currentTier.threshold) / (nextTier.threshold - currentTier.threshold)) * 100
    : 100;
  
  const tasksToNextTier = nextTier ? nextTier.threshold - completedCount : 0;

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-card border-b border-border px-3 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-1">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <h1 className="text-lg font-semibold text-foreground">Tier Progress</h1>
      </div>

      <div className="px-3 md:px-6 py-4 space-y-4">
        {/* Current Tier Card */}
        <Card className="p-4 bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
          <div className="flex items-center gap-4">
            <div className="text-5xl">{currentTier.emoji}</div>
            <div className="flex-1">
              <div className="text-sm text-muted-foreground">Current Tier</div>
              <div className="text-2xl font-bold text-foreground">{currentTier.name}</div>
              <div className="text-sm text-muted-foreground mt-1">
                {completedCount} tasks completed
              </div>
            </div>
            <div className={`w-12 h-12 rounded-full ${currentTier.color} flex items-center justify-center`}>
              <Trophy className="w-6 h-6 text-white" />
            </div>
          </div>
          
          {nextTier && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-muted-foreground">Progress to {nextTier.name}</span>
                <span className="font-semibold text-foreground">{tasksToNextTier} tasks to go</span>
              </div>
              <Progress value={progressToNext} className="h-2" />
              <div className="flex items-center justify-between text-xs text-muted-foreground mt-1">
                <span>{currentTier.threshold} tasks</span>
                <span>{nextTier.threshold} tasks</span>
              </div>
            </div>
          )}
        </Card>

        {/* Current Tier Benefits */}
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <Star className="w-5 h-5 text-amber-500" />
            <h2 className="text-base font-semibold text-foreground">Your Current Benefits</h2>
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

        {/* Next Tier Preview */}
        {nextTier && (
          <Card className="p-4 border-dashed">
            <div className="flex items-center gap-2 mb-3">
              <Target className="w-5 h-5 text-primary" />
              <h2 className="text-base font-semibold text-foreground">Unlock at {nextTier.name} Tier</h2>
              <span className="text-2xl ml-auto">{nextTier.emoji}</span>
            </div>
            <div className="space-y-2">
              {nextTier.benefits.map((benefit, idx) => (
                <div key={idx} className="flex items-center gap-2 opacity-70">
                  <Zap className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  <span className="text-sm text-muted-foreground">{benefit}</span>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* All Tiers */}
        <div className="pt-2">
          <h2 className="text-base font-semibold text-foreground mb-3 flex items-center gap-2">
            <Award className="w-5 h-5 text-primary" />
            All Tiers
          </h2>
          <div className="space-y-3">
            {tiers.map((tier, idx) => {
              const isCurrentTier = idx === currentTierIndex;
              const isUnlocked = idx <= currentTierIndex;
              
              return (
                <Card 
                  key={tier.name} 
                  className={`p-3 transition-all ${isCurrentTier ? `${tier.borderColor} border-2 bg-card` : isUnlocked ? 'bg-card' : 'bg-muted/30 opacity-60'}`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isUnlocked ? tier.color : 'bg-muted'}`}>
                      <span className="text-xl">{tier.emoji}</span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground">{tier.name}</span>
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
                        {tier.nextThreshold 
                          ? `${tier.threshold} - ${tier.nextThreshold - 1} tasks completed`
                          : `${tier.threshold}+ tasks completed`
                        }
                      </div>
                    </div>
                    <div className="text-right">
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
              Complete tasks quickly and maintain high ratings
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary">•</span>
              Keep your profile updated with skills and portfolio
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary">•</span>
              Respond promptly to task invitations
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary">•</span>
              Maintain excellent communication with clients
            </li>
          </ul>
        </Card>
      </div>

      <BottomNav />
    </div>
  );
};

export default TierProgress;

import { Card } from "@/components/ui/card";
import { TrendingUp, Calendar, DollarSign } from "lucide-react";
import { EarningsStats } from "@/hooks/useWalletAnalytics";

interface EarningsAnalyticsProps {
  earnings: EarningsStats;
  role: 'client' | 'tasker';
}

export const EarningsAnalytics = ({ earnings, role }: EarningsAnalyticsProps) => {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-ZA', {
      style: 'currency',
      currency: 'ZAR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const title = role === 'tasker' ? 'Earnings Overview' : 'Spending Overview';

  return (
    <div className="space-y-3">
      <div className="space-y-3 p-5 rounded-xl bg-gradient-to-br from-muted/30 to-muted/10 border border-border/50 shadow-card hover:shadow-elevated transition-all">
        <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium uppercase tracking-wide">
          <Calendar className="h-3.5 w-3.5" />
          <span>Last 7 Days</span>
        </div>
        <p className="text-2xl font-bold text-foreground">{formatCurrency(earnings.week)}</p>
      </div>

      <div className="space-y-3 p-5 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 shadow-card hover:shadow-elevated transition-all">
        <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium uppercase tracking-wide">
          <Calendar className="h-3.5 w-3.5" />
          <span>Last 30 Days</span>
        </div>
        <p className="text-2xl font-bold text-primary">{formatCurrency(earnings.month)}</p>
      </div>

      <div className="space-y-3 p-5 rounded-xl bg-gradient-to-br from-accent/10 to-accent/5 border border-accent/20 shadow-card hover:shadow-elevated transition-all">
        <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium uppercase tracking-wide">
          <DollarSign className="h-3.5 w-3.5" />
          <span>Last 90 Days</span>
        </div>
        <p className="text-2xl font-bold text-accent">{formatCurrency(earnings.ninetyDays)}</p>
      </div>
    </div>
  );
};

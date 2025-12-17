import { DollarSign, Clock, Banknote } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface TaskBudgetDisplayProps {
  budgetType?: string | null;
  budget?: number | null;
  minBudget?: number | null;
  maxBudget?: number | null;
  hourlyRate?: number | null;
  estimatedHours?: number | null;
  acceptedBidAmount?: number | null;
}

export const TaskBudgetDisplay = ({
  budgetType,
  budget,
  minBudget,
  maxBudget,
  hourlyRate,
  estimatedHours,
  acceptedBidAmount,
}: TaskBudgetDisplayProps) => {
  const isHourly = budgetType === "hourly";
  const hasAcceptedBid = acceptedBidAmount != null && acceptedBidAmount > 0;

  // If there's an accepted bid, show that as the final amount
  if (hasAcceptedBid) {
    return (
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center h-10 w-10 rounded-full bg-success/10">
          <Banknote className="h-5 w-5 text-success" />
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Agreed Amount</p>
          <p className="text-lg font-bold text-success">
            R{acceptedBidAmount.toLocaleString()}
          </p>
        </div>
      </div>
    );
  }

  // Hourly rate display
  if (isHourly && hourlyRate) {
    const estimatedTotal = estimatedHours ? hourlyRate * estimatedHours : null;
    
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center h-10 w-10 rounded-full bg-primary/10">
            <Clock className="h-5 w-5 text-primary" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-xs">Hourly Rate</Badge>
            </div>
            <p className="text-lg font-bold text-foreground">
              R{hourlyRate.toLocaleString()}/hr
            </p>
          </div>
        </div>
        
        {estimatedHours && (
          <div className="ml-13 pl-13 text-sm text-muted-foreground">
            <span className="font-medium">Est. {estimatedHours} hours</span>
            {estimatedTotal && (
              <span> • Total ~R{estimatedTotal.toLocaleString()}</span>
            )}
          </div>
        )}
      </div>
    );
  }

  // Fixed budget display (range or single value)
  const displayBudget = () => {
    if (minBudget && maxBudget && minBudget !== maxBudget) {
      return `R${minBudget.toLocaleString()} - R${maxBudget.toLocaleString()}`;
    }
    if (budget) {
      return `R${budget.toLocaleString()}`;
    }
    if (maxBudget) {
      return `R${maxBudget.toLocaleString()}`;
    }
    return "Budget not set";
  };

  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center justify-center h-10 w-10 rounded-full bg-primary/10">
        <DollarSign className="h-5 w-5 text-primary" />
      </div>
      <div className="flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-lg font-bold text-foreground">
            {displayBudget()}
          </p>
          <Badge variant="secondary" className="text-xs">Fixed Price</Badge>
        </div>
      </div>
    </div>
  );
};

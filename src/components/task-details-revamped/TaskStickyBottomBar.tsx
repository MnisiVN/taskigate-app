import { Heart, MessageSquare, Gavel, CreditCard, CheckCircle, Loader2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface TaskStickyBottomBarProps {
  // Display
  budget: string;
  budgetLabel?: string;
  
  // Actions
  primaryAction?: {
    label: string;
    icon?: React.ReactNode;
    onClick: () => void;
    disabled?: boolean;
    loading?: boolean;
    variant?: "default" | "success" | "warning";
  };
  secondaryAction?: {
    icon: React.ReactNode;
    onClick: () => void;
    disabled?: boolean;
  };
  tertiaryAction?: {
    icon: React.ReactNode;
    onClick: () => void;
    disabled?: boolean;
  };
  
  // State
  isVisible?: boolean;
}

export const TaskStickyBottomBar = ({
  budget,
  budgetLabel = "Budget",
  primaryAction,
  secondaryAction,
  tertiaryAction,
  isVisible = true,
}: TaskStickyBottomBarProps) => {
  if (!isVisible) return null;

  const getButtonVariant = () => {
    if (!primaryAction) return "default";
    switch (primaryAction.variant) {
      case "success":
        return "default";
      case "warning":
        return "outline";
      default:
        return "default";
    }
  };

  const getButtonClasses = () => {
    if (!primaryAction) return "";
    switch (primaryAction.variant) {
      case "success":
        return "bg-success hover:bg-success/90 text-white";
      case "warning":
        return "border-warning text-warning hover:bg-warning/10";
      default:
        return "";
    }
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50 safe-area-bottom">
      <div className="px-4 py-3">
        {/* Price Row */}
        <div className="flex items-center justify-between mb-3">
          <div>
            <span className="text-xs text-muted-foreground">{budgetLabel}</span>
            <div className="text-xl font-bold text-foreground">{budget}</div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {tertiaryAction && (
            <Button
              variant="outline"
              size="icon"
              className="h-12 w-12 shrink-0"
              onClick={tertiaryAction.onClick}
              disabled={tertiaryAction.disabled}
            >
              {tertiaryAction.icon}
            </Button>
          )}
          
          {secondaryAction && (
            <Button
              variant="outline"
              size="icon"
              className="h-12 w-12 shrink-0"
              onClick={secondaryAction.onClick}
              disabled={secondaryAction.disabled}
            >
              {secondaryAction.icon}
            </Button>
          )}

          {primaryAction && (
            <Button
              className={cn("flex-1 h-12 text-base font-semibold", getButtonClasses())}
              onClick={primaryAction.onClick}
              disabled={primaryAction.disabled || primaryAction.loading}
            >
              {primaryAction.loading ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  {primaryAction.icon && <span className="mr-2">{primaryAction.icon}</span>}
                  {primaryAction.label}
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

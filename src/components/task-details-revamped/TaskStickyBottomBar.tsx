import { Loader2, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useScrollDirection } from "@/hooks/useScrollDirection";

interface ActionConfig {
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: "default" | "success" | "warning" | "destructive" | "outline";
}

interface TaskStickyBottomBarProps {
  // Display
  budget: string;
  budgetLabel?: string;

  // Actions - new dual button layout
  leftAction?: ActionConfig;
  rightAction?: ActionConfig;

  // Legacy actions (kept for backward compatibility)
  primaryAction?: ActionConfig;
  secondaryAction?: {
    icon: React.ReactNode;
    label?: string;
    onClick: () => void;
    disabled?: boolean;
    variant?: "default" | "success" | "warning" | "destructive" | "outline";
  };
  tertiaryAction?: {
    icon: React.ReactNode;
    label?: string;
    onClick: () => void;
    disabled?: boolean;
  };

  // State
  isVisible?: boolean;
  
  // Profile incomplete flag
  profileIncomplete?: boolean;
  
  // Helper message displayed below buttons
  helperMessage?: string;
}

export const TaskStickyBottomBar = ({
  budget,
  budgetLabel = "Budget",
  leftAction,
  rightAction,
  primaryAction,
  secondaryAction,
  tertiaryAction,
  isVisible = true,
  profileIncomplete = false,
  helperMessage
}: TaskStickyBottomBarProps) => {
  const scrollVisible = useScrollDirection();
  const shouldShow = isVisible && scrollVisible;

  const getButtonClasses = (variant?: string) => {
    switch (variant) {
      case "success":
        return "bg-success hover:bg-success/90 text-white";
      case "warning":
        return "border-warning text-warning hover:bg-warning/10";
      case "destructive":
        return "bg-destructive hover:bg-destructive/90 text-destructive-foreground";
      default:
        // Default buttons use success (green) instead of primary (teal)
        return "bg-success hover:bg-success/90 text-white";
    }
  };

  const getButtonVariant = (variant?: string) => {
    switch (variant) {
      case "success":
      case "destructive":
        return "default";
      case "warning":
      case "outline":
        return "outline";
      default:
        return "default";
    }
  };

  // New dual button layout
  if (leftAction || rightAction) {
    return (
      <div className={cn(
        "fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50 safe-area-bottom lg:hidden transition-transform duration-300",
        shouldShow ? "translate-y-0" : "translate-y-full"
      )}>
        <div className="px-4 py-2">
          <div className="flex items-center gap-3">
            {leftAction && (
              <Button
                variant={getButtonVariant(leftAction.variant)}
                className={cn(
                  "flex-1 h-11 text-xs sm:text-sm font-semibold rounded-xl min-w-0 truncate",
                  getButtonClasses(leftAction.variant)
                )}
                onClick={leftAction.onClick}
                disabled={leftAction.disabled || leftAction.loading}
              >
                {leftAction.loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {leftAction.label && <span className="ml-2">Processing...</span>}
                  </>
                ) : (
                  <>
                    {!leftAction.label && leftAction.icon}
                    {leftAction.label}
                  </>
                )}
              </Button>
            )}
            {rightAction && (
              <Button
                variant={getButtonVariant(rightAction.variant)}
                className={cn(
                  "flex-1 h-11 text-xs sm:text-sm font-semibold rounded-xl min-w-0 truncate",
                  getButtonClasses(rightAction.variant)
                )}
                onClick={rightAction.onClick}
                disabled={rightAction.disabled || rightAction.loading}
              >
                {rightAction.loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {rightAction.label && <span className="ml-2">Processing...</span>}
                  </>
                ) : (
                  <>
                    {!rightAction.label && rightAction.icon}
                    {rightAction.label}
                  </>
                )}
              </Button>
            )}
          </div>
          {helperMessage && (
            <p className="text-[10px] text-muted-foreground text-center flex items-center justify-center gap-1 mt-1.5">
              <Shield className="h-3 w-3 flex-shrink-0 text-success" />
              <span className="truncate">{helperMessage}</span>
            </p>
          )}
        </div>
      </div>
    );
  }

  // Legacy layout with icon buttons
  return (
    <div className={cn(
      "fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50 safe-area-bottom lg:hidden transition-transform duration-300",
      shouldShow ? "translate-y-0" : "translate-y-full"
    )}>
      <div className="px-4 pt-2">
        <div className="flex items-center gap-2">
          {tertiaryAction && (
            <Button
              variant="outline"
              size={tertiaryAction.label ? "default" : "icon"}
              className={cn(
                "h-11 rounded-xl border-destructive text-destructive hover:bg-destructive/10",
                tertiaryAction.label ? "flex-1 min-w-0 px-3" : "w-11 shrink-0"
              )}
              onClick={tertiaryAction.onClick}
              disabled={tertiaryAction.disabled}
            >
              {tertiaryAction.icon}
              {tertiaryAction.label && <span className="truncate text-[11px] sm:text-sm">{tertiaryAction.label}</span>}
            </Button>
          )}

          {secondaryAction && (
            <Button
              variant={getButtonVariant(secondaryAction.variant)}
              className={cn(
                "flex-1 h-11 rounded-xl min-w-0 px-3 text-[11px] sm:text-sm",
                getButtonClasses(secondaryAction.variant)
              )}
              onClick={secondaryAction.onClick}
              disabled={secondaryAction.disabled}
            >
              {!secondaryAction.label && secondaryAction.icon}
              {secondaryAction.label}
            </Button>
          )}

          {primaryAction && (
            <Button
              variant={getButtonVariant(primaryAction.variant)}
              className={cn(
                "flex-1 h-11 text-[11px] sm:text-sm font-semibold rounded-xl min-w-0 px-3",
                getButtonClasses(primaryAction.variant)
              )}
              onClick={primaryAction.onClick}
              disabled={primaryAction.disabled || primaryAction.loading}
            >
              {primaryAction.loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {primaryAction.label && <span className="ml-2">Processing...</span>}
                </>
              ) : (
                <>
                  {!primaryAction.label && primaryAction.icon}
                  {primaryAction.label}
                </>
              )}
            </Button>
          )}
        </div>
        {profileIncomplete && (
          <p className="text-xs text-center text-muted-foreground mt-2">
            Ensure your profile is fully completed to submit offers.
          </p>
        )}
        {!profileIncomplete && helperMessage && (
          <p className="text-[10px] text-muted-foreground text-center flex items-center justify-center gap-1 mt-1.5">
            <Shield className="h-3 w-3 flex-shrink-0 text-success" />
            <span className="truncate">{helperMessage}</span>
          </p>
        )}
      </div>
    </div>
  );
};

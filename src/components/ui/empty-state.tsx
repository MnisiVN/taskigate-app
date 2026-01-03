import { cn } from "@/lib/utils";
import { Button } from "./button";
import tasktigerThinking from "@/assets/mascot/tasktiger-thinking.png";

interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
  size?: "sm" | "md" | "lg";
}

export const EmptyState = ({ 
  title, 
  description, 
  actionLabel, 
  onAction, 
  className,
  size = "md"
}: EmptyStateProps) => {
  const mascotSizes = {
    sm: "w-20 h-20",
    md: "w-28 h-28",
    lg: "w-36 h-36",
  };

  return (
    <div className={cn("flex flex-col items-center justify-center py-12 px-4", className)}>
      {/* TaskTiger Thinking Mascot */}
      <img 
        src={tasktigerThinking} 
        alt="TaskTiger is thinking" 
        className={cn("object-contain mb-4 drop-shadow-md", mascotSizes[size])}
      />
      
      <h3 className="text-lg font-semibold text-foreground mb-2 text-center">
        {title}
      </h3>
      
      {description && (
        <p className="text-sm text-muted-foreground text-center mb-6 max-w-xs">
          {description}
        </p>
      )}
      
      {actionLabel && onAction && (
        <Button variant="outline" onClick={onAction} className="rounded-full">
          {actionLabel}
        </Button>
      )}
    </div>
  );
};

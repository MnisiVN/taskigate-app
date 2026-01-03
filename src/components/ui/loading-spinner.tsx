import { cn } from "@/lib/utils";
import tasktigerWorking from "@/assets/mascot/tasktiger-working.png";

interface LoadingSpinnerProps {
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
  showMascot?: boolean;
}

export const LoadingSpinner = ({ size = "md", className, showMascot = false }: LoadingSpinnerProps) => {
  const sizeClasses = {
    xs: "w-6 h-6",
    sm: "w-16 h-16",
    md: "w-32 h-32",
    lg: "w-48 h-48",
  };

  const mascotSizes = {
    xs: "w-10 h-10",
    sm: "w-20 h-20",
    md: "w-28 h-28",
    lg: "w-40 h-40",
  };

  if (showMascot) {
    return (
      <div className={cn("flex flex-col items-center justify-center gap-3", className)}>
        <div className="relative">
          <img 
            src={tasktigerWorking} 
            alt="Loading..." 
            className={cn("object-contain animate-bounce", mascotSizes[size])}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col items-center justify-center", className)}>
      <div className="relative">
        <div className={cn("border-4 border-muted rounded-full", sizeClasses[size])}></div>
        <div className={cn(
          "absolute inset-0 border-4 border-transparent border-t-primary rounded-full animate-spin",
          sizeClasses[size]
        )}></div>
      </div>
    </div>
  );
};

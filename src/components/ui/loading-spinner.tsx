import { cn } from "@/lib/utils";

interface LoadingSpinnerProps {
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

export const LoadingSpinner = ({ size = "md", className }: LoadingSpinnerProps) => {
  const sizeClasses = {
    xs: "w-6 h-6",
    sm: "w-16 h-16",
    md: "w-32 h-32",
    lg: "w-48 h-48",
  };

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

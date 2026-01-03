import { LoadingSpinner } from "./loading-spinner";
import { cn } from "@/lib/utils";

interface LoadingOverlayProps {
  isOpen: boolean;
  message?: string;
  className?: string;
}

export const LoadingOverlay = ({ isOpen, message, className }: LoadingOverlayProps) => {
  if (!isOpen) return null;

  return (
    <div className={cn(
      "fixed inset-0 bg-background/95 backdrop-blur-sm z-[10000] flex items-center justify-center",
      className
    )}>
      <div className="flex flex-col items-center gap-4">
        <LoadingSpinner size="md" />
        {message && (
          <p className="text-foreground text-lg font-medium animate-pulse">
            {message}
          </p>
        )}
      </div>
    </div>
  );
};

import { cn } from "@/lib/utils";
import tasktigerWorking from "@/assets/mascot/tasktiger-working.png";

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
        {/* TaskTiger Working Mascot */}
        <div className="relative">
          <img 
            src={tasktigerWorking} 
            alt="TaskTiger is working..." 
            className="w-32 h-32 object-contain animate-bounce drop-shadow-lg"
          />
        </div>
        {message && (
          <p className="text-foreground text-lg font-medium animate-pulse text-center">
            {message}
          </p>
        )}
      </div>
    </div>
  );
};

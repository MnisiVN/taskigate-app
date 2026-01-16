import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

interface TaskDetailsSkeletonProps {
  onBack?: () => void;
}

export const TaskDetailsSkeleton = ({ onBack }: TaskDetailsSkeletonProps) => {
  return (
    <div className="min-h-screen bg-background animate-fade-in">
      {/* Mobile Header - matches TaskDetailsRevamped header structure */}
      <div className="lg:hidden bg-primary fixed top-0 left-0 right-0 z-50">
        <div className="flex items-center gap-3 px-2 py-2">
          <Button
            variant="outline"
            size="icon"
            onClick={onBack}
            className="h-10 w-10 border-primary-foreground/30 bg-primary/20 text-primary-foreground hover:bg-primary/40"
          >
            <ArrowLeft className="h-6 w-6" />
          </Button>
          <div className="relative overflow-hidden h-5 w-32 rounded bg-primary-foreground/15 before:absolute before:inset-0 before:-translate-x-full before:animate-shimmer before:bg-gradient-to-r before:from-transparent before:via-primary-foreground/25 before:to-transparent" />
          <div className="flex-1" />
          <div className="h-10 w-10 rounded-xl bg-primary-foreground/15 relative overflow-hidden before:absolute before:inset-0 before:-translate-x-full before:animate-shimmer before:bg-gradient-to-r before:from-transparent before:via-primary-foreground/25 before:to-transparent" />
        </div>
      </div>
      
      {/* Desktop Header */}
      <div className="hidden lg:block px-6 xl:px-12 pt-6">
        <Button
          variant="outline"
          size="sm"
          onClick={onBack}
          className="-ml-2 bg-background/50 border-border/30 hover:bg-background"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to tasks
        </Button>
      </div>
      
      {/* Spacer for fixed header on mobile */}
      <div className="lg:hidden h-[52px]" />

      {/* Photo Carousel Skeleton */}
      <div className="mt-0">
        <Skeleton className="w-full aspect-[16/9]" />
      </div>

      {/* Gray Divider */}
      <div className="h-2 bg-background" />

      {/* Title Section Skeleton */}
      <div className="bg-white px-4 py-4 space-y-3">
        {/* Title */}
        <Skeleton className="h-6 w-[85%]" />
        
        {/* Category and Time */}
        <div className="flex items-center gap-2">
          <Skeleton className="h-5 w-24 rounded-full" />
          <Skeleton className="h-4 w-20" />
        </div>

        {/* Separator */}
        <div className="border-t border-border pt-3" />

        {/* Status Banner */}
        <div className="flex items-center gap-2">
          <Skeleton className="h-5 w-5 rounded-full" />
          <Skeleton className="h-4 w-48" />
        </div>

        {/* Stats Row */}
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-1">
            <Skeleton className="h-4 w-4" />
            <Skeleton className="h-5 w-20" />
          </div>
          <div className="flex items-center gap-1">
            <Skeleton className="h-4 w-4" />
            <Skeleton className="h-4 w-24" />
          </div>
          <div className="flex items-center gap-1">
            <Skeleton className="h-4 w-4" />
            <Skeleton className="h-4 w-16" />
          </div>
        </div>
      </div>

      {/* Gray Divider */}
      <div className="h-2 bg-background" />

      {/* Description Section */}
      <div className="bg-white px-4 py-4 space-y-3">
        <Skeleton className="h-5 w-24" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-[70%]" />
        </div>
      </div>

      {/* Gray Divider */}
      <div className="h-2 bg-background" />

      {/* Requirements Section */}
      <div className="bg-white px-4 py-4 space-y-3">
        <Skeleton className="h-5 w-28" />
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-4 rounded-full" />
            <Skeleton className="h-4 w-48" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-4 rounded-full" />
            <Skeleton className="h-4 w-40" />
          </div>
        </div>
      </div>

      {/* Gray Divider */}
      <div className="h-2 bg-background" />

      {/* Client Section */}
      <div className="bg-white px-4 py-4 space-y-3">
        <Skeleton className="h-5 w-20" />
        <div className="flex items-center gap-3">
          <Skeleton className="h-12 w-12 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-32" />
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-4" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-20" />
            </div>
          </div>
          <Skeleton className="h-9 w-24 rounded-xl" />
        </div>
      </div>

      {/* Gray Divider */}
      <div className="h-2 bg-background" />

      {/* Bids Section */}
      <div className="bg-white px-4 py-4 space-y-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-5 w-16" />
        </div>
        
        {/* Bid Items */}
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="border border-border rounded-xl p-3">
              <div className="flex items-start gap-3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-5 w-16" />
                  </div>
                  <Skeleton className="h-3 w-full" />
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-3 w-12" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom padding for sticky bar */}
      <div className="h-16 lg:hidden" />

      {/* Sticky Bottom Bar Skeleton - matches new dual-button layout */}
      <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50 lg:hidden">
        <div className="px-4 py-2">
          <div className="flex items-center gap-3">
            <Skeleton className="h-11 flex-1 rounded-xl" />
            <Skeleton className="h-11 flex-1 rounded-xl" />
          </div>
          {/* Helper message skeleton */}
          <div className="flex items-center justify-center gap-1 mt-1.5">
            <Skeleton className="h-3 w-3 rounded-full" />
            <Skeleton className="h-3 w-32" />
          </div>
        </div>
      </div>
    </div>
  );
};

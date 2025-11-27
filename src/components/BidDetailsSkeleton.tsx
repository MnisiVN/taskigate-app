import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

interface BidDetailsSkeletonProps {
  onBack?: () => void;
  showMobileHeader?: boolean;
}

export const BidDetailsSkeleton = ({ onBack, showMobileHeader = true }: BidDetailsSkeletonProps) => {
  return (
    <div className="min-h-screen bg-background animate-fade-in">
      {/* Mobile Sticky Header */}
      {showMobileHeader && (
        <div className="md:hidden bg-primary backdrop-blur-sm border-b border-primary-foreground/20 sticky top-0 z-[1000]">
          <div className="flex items-center gap-3 p-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={onBack}
              className="shrink-0 h-9 w-9 text-primary-foreground hover:bg-primary-foreground/10"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <Skeleton className="h-5 w-24 bg-primary-foreground/20" />
          </div>
        </div>
      )}

      {/* Desktop Back Button */}
      <div className="hidden md:block container mx-auto px-4 pt-4">
        <Skeleton className="h-10 w-24 mb-6 rounded-md" />
      </div>

      <div className="container mx-auto px-[5px] pb-4 pt-4 md:pt-0 md:px-4">
        {/* Main Bid Card */}
        <Card className="p-4 md:p-6">
          <div className="space-y-4 md:space-y-6">
            {/* Tasker Profile Section */}
            <div className="flex items-start gap-3 md:gap-4">
              <Skeleton className="h-14 w-14 md:h-16 md:w-16 rounded-full shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <Skeleton className="h-6 w-32 md:w-40 rounded-sm" />
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <Skeleton className="h-4 w-4 rounded" />
                  <Skeleton className="h-4 w-16 rounded-sm" />
                  <Skeleton className="h-1 w-1 rounded-full" />
                  <Skeleton className="h-4 w-24 rounded-sm" />
                </div>
                <Skeleton className="h-4 w-28 rounded-sm" />
              </div>
            </div>

            <Separator />

            {/* Bid Amount Section */}
            <div className="space-y-3">
              <div className="flex items-baseline justify-between">
                <Skeleton className="h-4 w-24 rounded-sm" />
                <Skeleton className="h-8 w-24 rounded-sm" />
              </div>
              <div className="flex items-center justify-between text-sm">
                <Skeleton className="h-4 w-32 rounded-sm" />
                <Skeleton className="h-4 w-20 rounded-sm" />
              </div>
              <div className="flex items-center justify-between text-sm">
                <Skeleton className="h-4 w-28 rounded-sm" />
                <Skeleton className="h-4 w-16 rounded-sm" />
              </div>
            </div>

            <Separator />

            {/* Proposal Section */}
            <div className="space-y-2">
              <Skeleton className="h-5 w-20 rounded-sm" />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-full rounded-sm" />
                <Skeleton className="h-4 w-full rounded-sm" />
                <Skeleton className="h-4 w-[85%] rounded-sm" />
                <Skeleton className="h-4 w-[70%] rounded-sm" />
              </div>
            </div>

            {/* Attachments Section */}
            <div className="space-y-2">
              <Skeleton className="h-5 w-28 rounded-sm" />
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                <Skeleton className="aspect-square rounded-lg" />
                <Skeleton className="aspect-square rounded-lg" />
                <Skeleton className="aspect-square rounded-lg" />
              </div>
            </div>

            <Separator />

            {/* Timeline Section */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-4 rounded" />
                <Skeleton className="h-4 w-32 rounded-sm" />
              </div>
              <Skeleton className="h-4 w-20 rounded-sm" />
            </div>
          </div>
        </Card>

        {/* Task Info Card */}
        <Card className="p-4 md:p-6 mt-4">
          <div className="space-y-3">
            <Skeleton className="h-5 w-24 rounded-sm" />
            <Skeleton className="h-6 w-full max-w-md rounded-sm" />
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex items-center gap-1">
                <Skeleton className="h-4 w-4 rounded" />
                <Skeleton className="h-4 w-20 rounded-sm" />
              </div>
              <div className="flex items-center gap-1">
                <Skeleton className="h-4 w-4 rounded" />
                <Skeleton className="h-4 w-24 rounded-sm" />
              </div>
            </div>
          </div>
        </Card>

        {/* Action Buttons - Desktop */}
        <div className="hidden md:flex gap-3 mt-6">
          <Skeleton className="h-10 w-32 rounded-md" />
          <Skeleton className="h-10 flex-1 rounded-md" />
        </div>
      </div>

      {/* Floating Action Bar - Mobile */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-background border-t border-border p-4 z-50">
        <Skeleton className="h-11 w-full rounded-md" />
      </div>
    </div>
  );
};

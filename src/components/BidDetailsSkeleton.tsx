import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { BottomNav } from "@/components/BottomNav";

interface BidDetailsSkeletonProps {
  onBack?: () => void;
  showMobileHeader?: boolean;
}

export const BidDetailsSkeleton = ({ onBack, showMobileHeader = true }: BidDetailsSkeletonProps) => {
  return (
    <>
      <SidebarNav />
      <div className="min-h-screen pb-20 lg:pb-6 lg:pl-64 bg-background animate-fade-in">
        {/* Mobile Sticky Header */}
        {showMobileHeader && (
          <div className="md:hidden bg-primary backdrop-blur-sm border-b border-primary-foreground/20 sticky top-0 z-[1000]">
            <div className="flex items-center gap-3 p-4">
              <Button
                variant="outline"
                size="icon"
                onClick={onBack}
                className="h-10 w-10 border-primary-foreground/30 bg-primary/20 text-primary-foreground hover:bg-primary/40"
              >
                <ArrowLeft className="h-6 w-6" />
              </Button>
              <Skeleton className="h-5 w-24 bg-primary-foreground/20" />
            </div>
          </div>
        )}

        {/* Desktop Back Button */}
        <div className="hidden md:block container mx-auto px-4 pt-4">
          <Skeleton className="h-9 w-20 mb-4 rounded-xl" />
        </div>

        <div className="container mx-auto px-[9px] pb-20 pt-4 md:pt-0 md:px-4">
          {/* Main Bid Card */}
          <Card className="p-4">
            <div className="space-y-4">
              {/* Tasker Profile Section */}
              <div className="flex items-start gap-3">
                <Skeleton className="h-14 w-14 rounded-full shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </div>
                  <div className="flex items-center gap-2 mb-1">
                    <Skeleton className="h-4 w-4 rounded" />
                    <Skeleton className="h-4 w-12" />
                    <Skeleton className="h-4 w-20" />
                  </div>
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>

              {/* Separator */}
              <div className="border-t border-border" />

              {/* Bid Amount Section */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-6 w-20" />
                </div>
                <div className="flex items-center justify-between">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-3 w-16" />
                </div>
              </div>

              {/* Separator */}
              <div className="border-t border-border" />

              {/* Proposal Section */}
              <div className="space-y-2">
                <Skeleton className="h-4 w-16" />
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-[80%]" />
                </div>
              </div>

              {/* Attachments Section */}
              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <div className="grid grid-cols-3 gap-2">
                  <Skeleton className="aspect-square rounded-xl" />
                  <Skeleton className="aspect-square rounded-xl" />
                  <Skeleton className="aspect-square rounded-xl" />
                </div>
              </div>
            </div>
          </Card>

          {/* Task Info Card */}
          <Card className="p-4 mt-3">
            <div className="space-y-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-5 w-full max-w-xs" />
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1">
                  <Skeleton className="h-4 w-4" />
                  <Skeleton className="h-3 w-16" />
                </div>
                <div className="flex items-center gap-1">
                  <Skeleton className="h-4 w-4" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Floating Action Bar - Mobile */}
        <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border p-3 z-50 lg:hidden">
          <div className="flex gap-2">
            <Skeleton className="h-10 w-10 rounded-xl" />
            <Skeleton className="h-10 flex-1 rounded-xl" />
          </div>
        </div>
      </div>
      <BottomNav />
    </>
  );
};

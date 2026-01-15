import { Skeleton } from "@/components/ui/skeleton";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { BottomNav } from "@/components/BottomNav";
import { cn } from "@/lib/utils";

// Profile header skeleton
export const ProfileHeaderSkeleton = () => (
  <div className="bg-card rounded-xl border border-border p-4">
    <div className="flex items-center gap-4">
      <Skeleton className="h-16 w-16 rounded-full" />
      <div className="flex-1">
        <Skeleton className="h-5 w-32 mb-2" />
        <Skeleton className="h-4 w-24" />
      </div>
    </div>
    <div className="flex gap-2 mt-4">
      <Skeleton className="h-9 flex-1 rounded-xl" />
      <Skeleton className="h-9 flex-1 rounded-xl" />
    </div>
  </div>
);

// Profile stats skeleton
export const ProfileStatsSkeleton = () => (
  <div className="grid grid-cols-4 gap-2">
    {[1, 2, 3, 4].map((i) => (
      <div key={i} className="bg-card rounded-xl border border-border p-3 text-center">
        <Skeleton className="h-6 w-8 mx-auto mb-1" />
        <Skeleton className="h-3 w-12 mx-auto" />
      </div>
    ))}
  </div>
);

// Profile section skeleton
export const ProfileSectionSkeleton = ({ lines = 3 }: { lines?: number }) => (
  <div className="bg-card rounded-xl border border-border p-4">
    <Skeleton className="h-5 w-24 mb-3" />
    <div className="space-y-2">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className="h-4 w-full" style={{ width: `${100 - i * 15}%` }} />
      ))}
    </div>
  </div>
);

// Skills list skeleton
export const SkillsListSkeleton = () => (
  <div className="bg-card rounded-xl border border-border p-4">
    <Skeleton className="h-5 w-16 mb-3" />
    <div className="flex flex-wrap gap-2">
      {[1, 2, 3, 4, 5].map((i) => (
        <Skeleton key={i} className="h-7 w-20 rounded-full" />
      ))}
    </div>
  </div>
);

// Portfolio grid skeleton
export const PortfolioGridSkeleton = () => (
  <div className="bg-card rounded-xl border border-border p-4">
    <Skeleton className="h-5 w-20 mb-3" />
    <div className="grid grid-cols-3 gap-2">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <Skeleton key={i} className="aspect-square rounded-lg" />
      ))}
    </div>
  </div>
);

// Full profile page skeleton
export const ProfilePageSkeleton = () => (
  <div className="min-h-screen space-y-4 p-4 animate-fade-in">
    <ProfileHeaderSkeleton />
    <ProfileStatsSkeleton />
    <ProfileSectionSkeleton lines={4} />
    <SkillsListSkeleton />
    <PortfolioGridSkeleton />
    <ProfileSectionSkeleton lines={3} />
    <ProfileSectionSkeleton lines={2} />
  </div>
);

// Tasker profile skeleton (public view)
export const TaskerProfileSkeleton = () => (
  <>
    <SidebarNav />
    <div className="min-h-screen pb-20 lg:pb-6 lg:pl-64 space-y-4 p-4 animate-fade-in">
      {/* Header with back button */}
      <div className="flex items-center gap-3 mb-4">
        <Skeleton className="h-10 w-10 rounded-xl" />
        <Skeleton className="h-6 w-32" />
      </div>
      
      {/* Profile card */}
      <div className="bg-card rounded-xl border border-border p-4">
        <div className="flex items-start gap-4">
          <Skeleton className="h-20 w-20 rounded-full" />
          <div className="flex-1">
            <Skeleton className="h-6 w-36 mb-2" />
            <Skeleton className="h-4 w-24 mb-2" />
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-4 rounded" />
              <Skeleton className="h-4 w-20" />
            </div>
          </div>
        </div>
        <div className="flex gap-2 mt-4">
          <Skeleton className="h-10 flex-1 rounded-xl" />
          <Skeleton className="h-10 flex-1 rounded-xl" />
        </div>
      </div>
      
      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-2">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-card rounded-xl border border-border p-3">
            <Skeleton className="h-6 w-12 mb-1" />
            <Skeleton className="h-3 w-16" />
          </div>
        ))}
      </div>
      
      {/* Bio */}
      <ProfileSectionSkeleton lines={3} />
      
      {/* Skills */}
      <SkillsListSkeleton />
      
      {/* Service areas */}
      <div className="bg-card rounded-xl border border-border p-4">
        <Skeleton className="h-5 w-28 mb-3" />
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center justify-between p-2 border border-border rounded-lg">
              <div>
                <Skeleton className="h-4 w-24 mb-1" />
                <Skeleton className="h-3 w-16" />
              </div>
              <Skeleton className="h-5 w-16" />
            </div>
          ))}
        </div>
      </div>
    </div>
    <BottomNav />
  </>
);

// Profile menu skeleton (Profile.tsx - settings/menu page)
export const ProfileMenuSkeleton = () => (
  <>
    <SidebarNav />
    <div className="min-h-screen bg-background pb-20 lg:pb-6 lg:pl-64 animate-fade-in">
      <div className="max-w-2xl lg:max-w-4xl mx-auto px-4 py-6 space-y-4">
        {/* User card */}
        <div className="bg-card rounded-xl border border-border p-6">
          <div className="flex items-center gap-4">
            <Skeleton className="h-16 w-16 rounded-full" />
            <div className="flex-1">
              <Skeleton className="h-6 w-32 mb-2" />
              <Skeleton className="h-4 w-48 mb-2" />
              <Skeleton className="h-4 w-24" />
            </div>
          </div>
          <div className="flex items-center justify-around mt-6 pt-4 border-t border-border">
            {[1, 2, 3].map((i) => (
              <div key={i} className="text-center flex-1">
                <Skeleton className="h-8 w-16 mx-auto mb-1" />
                <Skeleton className="h-3 w-12 mx-auto" />
              </div>
            ))}
          </div>
        </div>

        {/* Menu sections */}
        {[4, 4, 3, 1].map((count, sectionIdx) => (
          <div key={sectionIdx} className="space-y-3">
            <Skeleton className="h-4 w-24 ml-1" />
            <div className="bg-card rounded-xl border border-border divide-y divide-border">
              {Array.from({ length: count }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 p-4">
                  <Skeleton className="h-10 w-10 rounded-xl" />
                  <div className="flex-1">
                    <Skeleton className="h-4 w-28 mb-1" />
                    <Skeleton className="h-3 w-36" />
                  </div>
                  <Skeleton className="h-5 w-5" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
    <BottomNav />
  </>
);

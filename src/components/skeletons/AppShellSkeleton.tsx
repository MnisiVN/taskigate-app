import { SidebarNav } from '@/components/layout/SidebarNav';
import { BottomNav } from '@/components/BottomNav';
import { Skeleton } from '@/components/ui/skeleton';

// Generic app shell skeleton for protected routes
// Shows sidebar + content placeholder + bottom nav immediately
export const AppShellSkeleton = () => (
  <>
    <SidebarNav />
    <div className="min-h-screen bg-background lg:pl-64 pb-20">
      {/* Header skeleton */}
      <div className="bg-primary px-4 py-3 sticky top-0 z-10">
        <Skeleton className="h-6 w-32 bg-primary-foreground/20" />
      </div>
      
      {/* Content skeleton */}
      <div className="p-4 space-y-4">
        <Skeleton className="h-32 w-full rounded-xl" />
        <div className="grid grid-cols-2 gap-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    </div>
    <BottomNav />
  </>
);

// Admin shell skeleton - no bottom nav, different layout
export const AdminShellSkeleton = () => (
  <div className="min-h-screen flex bg-background">
    {/* Sidebar skeleton */}
    <div className="hidden lg:block w-64 border-r border-border p-4 space-y-4">
      <Skeleton className="h-8 w-32 mb-6" />
      {[...Array(8)].map((_, i) => (
        <Skeleton key={i} className="h-10 w-full rounded-lg" />
      ))}
    </div>
    {/* Content skeleton */}
    <div className="flex-1 p-6 space-y-4">
      <Skeleton className="h-8 w-48 mb-6" />
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  </div>
);

// Auth page skeleton - centered form
export const AuthSkeleton = () => (
  <div className="min-h-screen bg-background flex items-center justify-center p-4">
    <div className="w-full max-w-md space-y-6">
      <Skeleton className="h-12 w-32 mx-auto" />
      <Skeleton className="h-6 w-48 mx-auto" />
      <div className="space-y-4 mt-8">
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
    </div>
  </div>
);

// Form skeleton for inline form loading states
export const FormSkeleton = ({ className }: { className?: string }) => (
  <div className={`space-y-4 ${className || ''}`}>
    <Skeleton className="h-6 w-40" />
    <Skeleton className="h-24 w-full rounded-xl" />
    <Skeleton className="h-12 w-full rounded-xl" />
  </div>
);

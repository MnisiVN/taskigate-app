import { Skeleton } from "@/components/ui/skeleton";
import { Search } from "lucide-react";

// Single message bubble skeleton - WhatsApp style with inline timestamp
export const MessageBubbleSkeleton = ({ isOwn = false }: { isOwn?: boolean }) => (
  <div className={`flex gap-2 ${isOwn ? 'flex-row-reverse' : ''}`}>
    <Skeleton className="h-7 w-7 md:h-8 md:w-8 rounded-full shrink-0" />
    <div className={`max-w-[75%] ${isOwn ? 'flex flex-col items-end' : ''}`}>
      <Skeleton className="h-3 w-16 mb-1" />
      <Skeleton className={`h-14 ${isOwn ? 'w-40' : 'w-48'} rounded-2xl`} />
    </div>
  </div>
);

// Message thread skeleton
export const MessageThreadSkeleton = () => (
  <div className="space-y-4 p-4 animate-fade-in">
    <MessageBubbleSkeleton isOwn={false} />
    <MessageBubbleSkeleton isOwn={true} />
    <MessageBubbleSkeleton isOwn={false} />
    <MessageBubbleSkeleton isOwn={true} />
    <MessageBubbleSkeleton isOwn={false} />
  </div>
);

// Conversation list item skeleton - matches Messages.tsx ConversationListContent cards
export const ConversationItemSkeleton = () => (
  <div className="w-full flex gap-3 p-3 rounded-2xl border border-border bg-card">
    <Skeleton className="h-12 w-12 rounded-full flex-shrink-0" />
    <div className="flex-1 min-w-0 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-3 w-16" />
      </div>
      <Skeleton className="h-3 w-3/4" />
      <Skeleton className="h-3 w-full" />
    </div>
  </div>
);

// Conversation list skeleton - reusable for fallback and full page
export const ConversationListSkeleton = ({ count = 10 }: { count?: number }) => (
  <div className="px-4 pt-4 space-y-2 pb-4 animate-fade-in">
    {Array.from({ length: count }).map((_, i) => (
      <ConversationItemSkeleton key={i} />
    ))}
  </div>
);

// Messages page header skeleton - matches MessagesHeader in Messages.tsx
export const MessagesHeaderSkeleton = () => (
  <div className="bg-primary-solid px-4 py-3 flex items-center justify-between border-b border-border/50 shrink-0">
    <div className="flex items-center gap-3">
      <div>
        <div className="text-lg font-bold text-primary-foreground">Messages</div>
        <Skeleton className="h-3 w-28 mt-1 bg-primary-foreground/20" />
      </div>
    </div>
    <div className="flex items-center gap-2">
      {/* All/Unread filter button skeleton */}
      <Skeleton className="h-7 w-12 rounded-full bg-primary-foreground/20" />
      {/* Search icon - static */}
      <div className="p-2 rounded-xl bg-background/10 backdrop-blur-sm border border-background/20">
        <Search className="w-5 h-5 text-primary-foreground" />
      </div>
    </div>
  </div>
);

// Full Messages page skeleton - used as fallback in Messages.tsx
export const MessagesPageSkeleton = () => (
  <div className="min-h-screen pb-20 lg:pb-0 relative bg-background animate-fade-in">
    <MessagesHeaderSkeleton />
    <ConversationListSkeleton count={10} />
  </div>
);
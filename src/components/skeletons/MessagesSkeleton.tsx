import { Skeleton } from "@/components/ui/skeleton";
import { Search } from "lucide-react";

// Single message bubble skeleton - WhatsApp style with tail and inline timestamp
export const MessageBubbleSkeleton = ({ isOwn = false }: { isOwn?: boolean }) => (
  <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
    <div className="relative max-w-[75%]">
      {/* Bubble with tail */}
      <div
        className={`
          relative px-3 py-2 shadow-sm rounded-xl
          ${isOwn 
            ? 'bg-[hsl(142,70%,85%)] dark:bg-[hsl(142,50%,25%)] !rounded-tr-none' 
            : 'bg-card !rounded-tl-none'
          }
        `}
      >
        {/* WhatsApp-style tail SVG */}
        <svg
          className={`absolute top-0 w-2.5 h-3 ${isOwn ? '-right-2.5' : '-left-2.5'} ${
            isOwn 
              ? 'fill-[hsl(142,70%,85%)] dark:fill-[hsl(142,50%,25%)]' 
              : 'fill-card'
          }`}
          viewBox="0 0 10 12"
          preserveAspectRatio="none"
        >
          {isOwn ? (
            <path d="M0 0 L0 12 C3 9 7 4 10 0 Z" />
          ) : (
            <path d="M10 0 L10 12 C7 9 3 4 0 0 Z" />
          )}
        </svg>
        
        {/* Message content skeleton with inline timestamp */}
        <div className="flex flex-wrap items-end gap-x-2">
          <Skeleton className={`h-4 ${isOwn ? 'w-28' : 'w-36'} bg-foreground/10`} />
          <Skeleton className="h-3 w-10 ml-auto bg-foreground/10" />
        </div>
      </div>
    </div>
  </div>
);

// Multi-line message bubble skeleton for variety
export const MessageBubbleMultiLineSkeleton = ({ isOwn = false }: { isOwn?: boolean }) => (
  <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
    <div className="relative max-w-[75%]">
      <div
        className={`
          relative px-3 py-2 shadow-sm rounded-xl
          ${isOwn 
            ? 'bg-[hsl(142,70%,85%)] dark:bg-[hsl(142,50%,25%)] !rounded-tr-none' 
            : 'bg-card !rounded-tl-none'
          }
        `}
      >
        {/* WhatsApp-style tail SVG */}
        <svg
          className={`absolute top-0 w-2.5 h-3 ${isOwn ? '-right-2.5' : '-left-2.5'} ${
            isOwn 
              ? 'fill-[hsl(142,70%,85%)] dark:fill-[hsl(142,50%,25%)]' 
              : 'fill-card'
          }`}
          viewBox="0 0 10 12"
          preserveAspectRatio="none"
        >
          {isOwn ? (
            <path d="M0 0 L0 12 C3 9 7 4 10 0 Z" />
          ) : (
            <path d="M10 0 L10 12 C7 9 3 4 0 0 Z" />
          )}
        </svg>
        
        {/* Multi-line message content */}
        <div className="space-y-1.5">
          <Skeleton className={`h-4 ${isOwn ? 'w-44' : 'w-52'} bg-foreground/10`} />
          <div className="flex flex-wrap items-end gap-x-2">
            <Skeleton className={`h-4 ${isOwn ? 'w-32' : 'w-40'} bg-foreground/10`} />
            <Skeleton className="h-3 w-10 ml-auto bg-foreground/10" />
          </div>
        </div>
      </div>
    </div>
  </div>
);

// Grouped message skeleton (no tail, tighter spacing)
export const MessageBubbleGroupedSkeleton = ({ isOwn = false }: { isOwn?: boolean }) => (
  <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mt-0.5`}>
    <div className="relative max-w-[75%]">
      <div
        className={`
          relative px-3 py-2 shadow-sm rounded-xl
          ${isOwn 
            ? 'bg-[hsl(142,70%,85%)] dark:bg-[hsl(142,50%,25%)]' 
            : 'bg-card'
          }
        `}
      >
        <div className="flex flex-wrap items-end gap-x-2">
          <Skeleton className={`h-4 ${isOwn ? 'w-24' : 'w-32'} bg-foreground/10`} />
          <Skeleton className="h-3 w-10 ml-auto bg-foreground/10" />
        </div>
      </div>
    </div>
  </div>
);

// Message thread skeleton
export const MessageThreadSkeleton = () => (
  <div className="space-y-2 p-4 animate-fade-in">
    {/* Received message group */}
    <MessageBubbleMultiLineSkeleton isOwn={false} />
    <MessageBubbleGroupedSkeleton isOwn={false} />
    
    {/* Sent message */}
    <div className="mt-3">
      <MessageBubbleSkeleton isOwn={true} />
    </div>
    
    {/* Received message */}
    <div className="mt-3">
      <MessageBubbleMultiLineSkeleton isOwn={false} />
    </div>
    
    {/* Sent message group */}
    <div className="mt-3">
      <MessageBubbleSkeleton isOwn={true} />
    </div>
    <MessageBubbleGroupedSkeleton isOwn={true} />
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

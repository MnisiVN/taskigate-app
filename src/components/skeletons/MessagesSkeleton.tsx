import { Skeleton } from "@/components/ui/skeleton";

// Single message bubble skeleton
export const MessageBubbleSkeleton = ({ isOwn = false }: { isOwn?: boolean }) => (
  <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
    <div className={`max-w-[75%] ${isOwn ? 'items-end' : 'items-start'}`}>
      <Skeleton className={`h-12 ${isOwn ? 'w-40' : 'w-48'} rounded-2xl`} />
      <Skeleton className="h-3 w-12 mt-1" />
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

// Conversation list item skeleton
export const ConversationItemSkeleton = () => (
  <div className="flex items-center gap-3 p-3 border-b border-border">
    <Skeleton className="h-12 w-12 rounded-full flex-shrink-0" />
    <div className="flex-1 min-w-0">
      <div className="flex items-center justify-between mb-1">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-3 w-12" />
      </div>
      <Skeleton className="h-3 w-full" />
    </div>
  </div>
);

// Conversation list skeleton
export const ConversationListSkeleton = ({ count = 6 }: { count?: number }) => (
  <div className="animate-fade-in">
    {Array.from({ length: count }).map((_, i) => (
      <ConversationItemSkeleton key={i} />
    ))}
  </div>
);

// Messages page skeleton (with split view)
export const MessagesPageSkeleton = () => (
  <div className="flex min-h-screen pb-20 lg:pb-6 lg:pl-64 animate-fade-in">
    {/* Conversation list */}
    <div className="w-full lg:w-96 border-r border-border">
      <div className="p-3 border-b border-border">
        <Skeleton className="h-10 w-full rounded-xl" />
      </div>
      <ConversationListSkeleton count={10} />
    </div>
    
    {/* Chat area (desktop) */}
    <div className="hidden lg:flex flex-1 flex-col">
      {/* Chat header */}
      <div className="flex items-center gap-3 p-4 border-b border-border">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div>
          <Skeleton className="h-4 w-32 mb-1" />
          <Skeleton className="h-3 w-20" />
        </div>
      </div>
      
      {/* Messages */}
      <div className="flex-1 p-4">
        <MessageThreadSkeleton />
      </div>
      
      {/* Input */}
      <div className="p-4 border-t border-border">
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
    </div>
  </div>
);

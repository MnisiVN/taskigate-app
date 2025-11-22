import { useState } from "react";
import { useMessageReactions } from "@/hooks/useMessageReactions";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Smile, Plus } from "lucide-react";

interface MessageReactionsProps {
  messageId: string;
  currentUserId: string;
}

const COMMON_EMOJIS = ['👍', '❤️', '😊', '😂', '🎉', '🔥', '👏', '✅'];

export const MessageReactions = ({ messageId, currentUserId }: MessageReactionsProps) => {
  const { groupedReactions, addReaction, removeReaction } = useMessageReactions(messageId);
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  const handleReactionClick = (emoji: string) => {
    const reactions = groupedReactions[emoji] || [];
    const userReacted = reactions.some(r => r.user_id === currentUserId);

    if (userReacted) {
      removeReaction.mutate({ emoji });
    } else {
      addReaction.mutate({ emoji });
    }
  };

  const handleAddReaction = (emoji: string) => {
    addReaction.mutate({ emoji });
    setIsPickerOpen(false);
  };

  const hasReactions = Object.keys(groupedReactions).length > 0;

  return (
    <div className="flex items-center gap-1 flex-wrap mt-1">
      {/* Existing reactions */}
      {Object.entries(groupedReactions).map(([emoji, reactions]) => {
        const count = reactions.length;
        const userReacted = reactions.some(r => r.user_id === currentUserId);
        
        return (
          <Button
            key={emoji}
            variant={userReacted ? "default" : "outline"}
            size="sm"
            className="h-6 px-2 text-xs gap-1"
            onClick={() => handleReactionClick(emoji)}
          >
            <span>{emoji}</span>
            <span>{count}</span>
          </Button>
        );
      })}

      {/* Add reaction button */}
      <Popover open={isPickerOpen} onOpenChange={setIsPickerOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0"
          >
            {hasReactions ? <Plus className="h-3 w-3" /> : <Smile className="h-3 w-3" />}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-2" align="start">
          <div className="grid grid-cols-4 gap-1">
            {COMMON_EMOJIS.map((emoji) => (
              <Button
                key={emoji}
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0 text-lg hover:scale-125 transition-transform"
                onClick={() => handleAddReaction(emoji)}
              >
                {emoji}
              </Button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
};

import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { User, Eye } from "lucide-react";

interface TaskDescriptionCardProps {
  description: string;
  postedBy?: {
    name: string;
    avatar: string;
  };
  isTaskOwner?: boolean;
}

export const TaskDescriptionCard = ({ description, postedBy, isTaskOwner = false }: TaskDescriptionCardProps) => {
  return (
    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
      <h2 className="text-sm md:text-base font-semibold text-foreground mb-3">Task Description</h2>
      
      <p className="text-muted-foreground text-xs md:text-sm leading-relaxed whitespace-pre-wrap mb-3">
        {description}
      </p>
      
      {postedBy && (
        <div className="flex items-center space-x-2 pt-3 border-t border-border">
          {isTaskOwner ? (
            <>
              <Avatar className="w-8 h-8 flex-shrink-0">
                <AvatarImage src={postedBy.avatar} alt={postedBy.name} />
                <AvatarFallback className="text-xs">
                  {postedBy.name.split(' ').map(n => n.charAt(0)).join('').slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-xs font-medium text-foreground">You posted this task</p>
                <div className="flex items-center text-xs text-muted-foreground">
                  <Eye className="mr-1 h-3 w-3" />
                  <span>Visible to taskers</span>
                </div>
              </div>
            </>
          ) : (
            <>
              <Avatar className="w-8 h-8 flex-shrink-0">
                <AvatarImage src={postedBy.avatar} alt={postedBy.name} />
                <AvatarFallback className="text-xs">
                  {postedBy.name.split(' ').map(n => n.charAt(0)).join('').slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-xs font-medium text-foreground">Posted by {postedBy.name}</p>
                <div className="flex items-center text-xs text-muted-foreground">
                  <User className="mr-1 h-3 w-3" />
                  <span>Client</span>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

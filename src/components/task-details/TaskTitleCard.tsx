import { MapPin, Clock, Tag, Eye, Gavel, Bookmark, User } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";

interface TaskTitleCardProps {
  title: string;
  budget: string;
  location: string;
  isRemote: boolean;
  category?: string;
  timeAgo: string;
  postedBy?: {
    name: string;
    avatar: string;
  };
  totalBidCount?: number;
  isTaskOwner?: boolean;
  isAssigned?: boolean;
}

export const TaskTitleCard = ({
  title,
  budget,
  location,
  isRemote,
  category,
  timeAgo,
  postedBy,
  totalBidCount = 0,
  isTaskOwner = false,
  isAssigned = false,
}: TaskTitleCardProps) => {
  return (
    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1 pr-2">
          <h1 className="text-base md:text-lg font-bold text-foreground mb-2 leading-tight">{title}</h1>
          <div className="flex flex-col space-y-1 text-xs text-muted-foreground">
            <div className="flex items-center">
              <MapPin className="mr-1 h-3 w-3 text-primary flex-shrink-0" />
              <span className="truncate">{isRemote ? "Remote" : location}</span>
            </div>
            <div className="flex items-center">
              <Clock className="mr-1 h-3 w-3 text-muted-foreground flex-shrink-0" />
              <span>{timeAgo}</span>
            </div>
          </div>
        </div>
        <div className="text-right flex-shrink-0">
          <div className="text-lg md:text-xl font-bold text-foreground">{budget}</div>
          <div className="text-xs text-muted-foreground">{isAssigned ? "Accepted Budget" : "Budget"}</div>
        </div>
      </div>
      
      <div className="flex items-center flex-wrap gap-2 mb-2">
        {category && (
          <span className="px-2 py-0.5 bg-primary/10 text-primary text-xs font-medium rounded-full">
            <Tag className="inline h-3 w-3 mr-1" />
            {category}
          </span>
        )}
        <span className="px-2 py-0.5 bg-success/10 text-success text-xs font-medium rounded-full">
          <MapPin className="inline h-3 w-3 mr-1" />
          {isRemote ? "Remote" : "In-person"}
        </span>
      </div>
      
      {postedBy && (
        <div className="flex items-center justify-between pt-3 border-t border-border">
          <div className="flex items-center space-x-2">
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
          <div className="flex items-center text-xs text-muted-foreground">
            <Gavel className="mr-1 h-3 w-3" />
            <span>{totalBidCount}</span>
          </div>
        </div>
      )}
    </div>
  );
};

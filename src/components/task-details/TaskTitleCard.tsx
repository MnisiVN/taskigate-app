import { MapPin, Clock, Tag, Gavel } from "lucide-react";

interface TaskTitleCardProps {
  title: string;
  budget: string;
  location: string;
  isRemote: boolean;
  category?: string;
  timeAgo: string;
  totalBidCount?: number;
  isAssigned?: boolean;
}

export const TaskTitleCard = ({
  title,
  budget,
  location,
  isRemote,
  category,
  timeAgo,
  totalBidCount = 0,
  isAssigned = false,
}: TaskTitleCardProps) => {
  return (
    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1 pr-2">
          <h1 className="text-base md:text-lg font-bold text-foreground mb-2 leading-tight">{title}</h1>
        </div>
        <div className="text-right flex-shrink-0">
          <div className="text-lg md:text-xl font-bold text-foreground">{budget}</div>
          <div className="text-xs text-muted-foreground mb-2">{isAssigned ? "Accepted Budget" : "Budget"}</div>
          <div className="flex items-center justify-end gap-3 text-xs text-muted-foreground">
            <div className="flex items-center">
              <Clock className="mr-1 h-3 w-3 text-muted-foreground flex-shrink-0" />
              <span>{timeAgo}</span>
            </div>
            {totalBidCount > 0 && (
              <div className="flex items-center">
                <Gavel className="mr-1 h-3 w-3" />
                <span>{totalBidCount} {totalBidCount === 1 ? 'bid' : 'bids'}</span>
              </div>
            )}
          </div>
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
    </div>
  );
};

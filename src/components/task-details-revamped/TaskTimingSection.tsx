import { Calendar, Clock, AlertCircle } from "lucide-react";
import { format } from "date-fns";

interface TaskTimingSectionProps {
  dateOption?: string | null;
  specificDate?: string | null;
  hasPreferredTime?: boolean | null;
  preferredTime?: string | null;
  isUrgent?: boolean;
}

export const TaskTimingSection = ({
  dateOption,
  specificDate,
  hasPreferredTime,
  preferredTime,
  isUrgent,
}: TaskTimingSectionProps) => {
  // Format date option to human-readable text
  const getDateDisplay = () => {
    if (!dateOption) return null;
    
    switch (dateOption) {
      case "flexible":
        return "Flexible timing";
      case "on-date":
        if (specificDate) {
          return `On ${format(new Date(specificDate), "EEEE, MMMM d, yyyy")}`;
        }
        return "On a specific date";
      case "before-date":
        if (specificDate) {
          return `Before ${format(new Date(specificDate), "MMMM d, yyyy")}`;
        }
        return "Before a specific date";
      default:
        return null;
    }
  };

  // Format preferred time
  const getTimeDisplay = () => {
    if (!hasPreferredTime || !preferredTime) return null;
    
    // Check if it's a named time period or specific time
    const timePeriods: Record<string, string> = {
      "morning": "Morning (8am - 12pm)",
      "afternoon": "Afternoon (12pm - 5pm)",
      "evening": "Evening (5pm - 8pm)",
    };
    
    if (timePeriods[preferredTime.toLowerCase()]) {
      return timePeriods[preferredTime.toLowerCase()];
    }
    
    // If it's a specific time, format it nicely
    return `Around ${preferredTime}`;
  };

  const dateDisplay = getDateDisplay();
  const timeDisplay = getTimeDisplay();

  if (!dateDisplay && !timeDisplay && !isUrgent) return null;

  return (
    <div className="space-y-3">
      {/* Timing Items */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Date Preference */}
        {dateDisplay && (
          <div className="flex items-center gap-2 text-xs xs:text-sm">
            <div className="flex items-center justify-center h-7 w-7 xs:h-8 xs:w-8 rounded-full bg-primary/10">
              <Calendar className="h-3.5 w-3.5 xs:h-4 xs:w-4 text-primary" />
            </div>
            <span className="text-foreground">{dateDisplay}</span>
          </div>
        )}
        
        {/* Time Preference */}
        {timeDisplay && (
          <div className="flex items-center gap-2 text-xs xs:text-sm">
            <div className="flex items-center justify-center h-7 w-7 xs:h-8 xs:w-8 rounded-full bg-primary/10">
              <Clock className="h-3.5 w-3.5 xs:h-4 xs:w-4 text-primary" />
            </div>
            <span className="text-foreground">{timeDisplay}</span>
          </div>
        )}
      </div>

      {/* Urgent Text */}
      {isUrgent && (
        <div className="flex items-center gap-2 text-xs xs:text-sm text-destructive font-medium">
          <div className="flex items-center justify-center h-7 w-7 xs:h-8 xs:w-8 rounded-full bg-destructive/10">
            <AlertCircle className="h-3.5 w-3.5 xs:h-4 xs:w-4 text-destructive" />
          </div>
          <span>URGENT - Needs immediate attention</span>
        </div>
      )}
    </div>
  );
};

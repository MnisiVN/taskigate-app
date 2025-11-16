import { Card, CardContent } from "@/components/ui/card";
import { MapPin, Calendar, DollarSign, Clock, Image as ImageIcon } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";
import { Badge } from "@/components/ui/badge";

type Task = Tables<'tasks'>;

interface TaskInfoCardProps {
  task: Task;
}

export function TaskInfoCard({ task }: TaskInfoCardProps) {
  return (
    <Card>
      <CardContent className="p-3 space-y-3">
        <div>
          <h2 className="text-lg font-bold text-foreground mb-1">{task.title}</h2>
          {task.category && (
            <Badge variant="outline" className="text-xs">
              {task.category}
            </Badge>
          )}
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed">
          {task.description}
        </p>

        <div className="space-y-2">
          {/* Budget */}
          <div className="flex items-center gap-2 text-sm">
            <DollarSign className="w-4 h-4 text-muted-foreground" />
            <span className="text-foreground font-semibold">
              R{task.budget.toFixed(0)}
            </span>
            {task.budget_type && (
              <span className="text-muted-foreground">• {task.budget_type}</span>
            )}
          </div>

          {/* Location */}
          {task.location && (
            <div className="flex items-center gap-2 text-sm">
              <MapPin className="w-4 h-4 text-muted-foreground" />
              <span className="text-muted-foreground">{task.location}</span>
              {task.location_type && (
                <Badge variant="outline" className="text-xs">
                  {task.location_type}
                </Badge>
              )}
            </div>
          )}

          {/* Date/Time */}
          {(task.specific_date || task.date_option) && (
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <span className="text-muted-foreground">
                {task.specific_date
                  ? new Date(task.specific_date).toLocaleDateString()
                  : task.date_option}
              </span>
              {task.has_preferred_time && task.preferred_time && (
                <>
                  <Clock className="w-4 h-4 text-muted-foreground ml-2" />
                  <span className="text-muted-foreground">{task.preferred_time}</span>
                </>
              )}
            </div>
          )}

          {/* Urgency */}
          {task.is_urgent && (
            <Badge variant="warning" className="text-xs">
              Urgent
            </Badge>
          )}
        </div>

        {/* Attachments */}
        {task.attachments && task.attachments.length > 0 && (
          <div className="pt-2">
            <div className="flex items-center gap-2 mb-2">
              <ImageIcon className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium text-foreground">
                Attachments ({task.attachments.length})
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {task.attachments.map((url, index) => (
                <div
                  key={index}
                  className="aspect-square rounded-lg bg-muted overflow-hidden"
                >
                  <img
                    src={url}
                    alt={`Attachment ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

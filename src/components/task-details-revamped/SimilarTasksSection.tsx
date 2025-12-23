import { ArrowRight, MapPin, Clock, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { useSimilarTasks } from "@/hooks/useSimilarTasks";
import { formatTaskBudget } from "@/lib/utils";
import { getCategoryImage } from "@/lib/categoryImages";

interface SimilarTasksSectionProps {
  taskId: string;
  categorySlug: string | null | undefined;
}

export function SimilarTasksSection({ taskId, categorySlug }: SimilarTasksSectionProps) {
  const navigate = useNavigate();
  const { data: similarTasks, isLoading } = useSimilarTasks(taskId, categorySlug);

  if (isLoading) {
    return (
      <div className="space-y-3">
        <h3 className="text-sm font-medium text-muted-foreground">Similar Tasks</h3>
        <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="flex-shrink-0 w-[260px] p-3">
              <Skeleton className="h-24 w-full rounded-lg mb-2" />
              <Skeleton className="h-4 w-3/4 mb-2" />
              <Skeleton className="h-3 w-1/2" />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!similarTasks || similarTasks.length === 0) {
    return null;
  }

  const isNewTask = (createdAt: string) => {
    const hoursSinceCreation = (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60);
    return hoursSinceCreation <= 24;
  };

  return (
    <>
      <div className="h-2 bg-background lg:hidden" />
      <div className="bg-card px-4 pt-3 pb-6 lg:mt-4 lg:rounded-2xl lg:border lg:border-border">
        <div className="space-y-3">
          <div className="flex items-center justify-between -mt-1">
            <h3 className="text-sm font-medium text-muted-foreground">Similar Tasks</h3>
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-xs text-primary"
              onClick={() => navigate("/discover")}
            >
              View All
              <ArrowRight className="h-3 w-3 ml-1" />
            </Button>
          </div>
          
          <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
            {similarTasks.map((task) => {
              const imageUrl = task.attachments?.[0] || getCategoryImage(task.category_slug);
              const isNew = isNewTask(task.created_at);
              
              return (
                <Card 
                  key={task.id}
                  className="flex-shrink-0 w-[260px] overflow-hidden cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => navigate(`/tasks/${task.id}`)}
                >
                  {/* Image */}
                  <div className="relative h-24 bg-muted">
                    <img 
                      src={imageUrl} 
                      alt={task.title}
                      className="w-full h-full object-cover"
                    />
                    {/* Badges */}
                    <div className="absolute top-2 left-2 flex gap-1">
                      {task.is_urgent && (
                        <Badge className="text-[8px] px-1.5 py-0.5 bg-destructive/90 text-destructive-foreground">
                          Urgent
                        </Badge>
                      )}
                      {isNew && (
                        <Badge className="text-[8px] px-1.5 py-0.5 bg-green-500 text-white">
                          <Sparkles className="h-2 w-2 mr-0.5" />
                          New
                        </Badge>
                      )}
                    </div>
                  </div>
                  
                  {/* Content */}
                  <div className="p-3 space-y-2">
                    <h4 className="font-medium text-sm line-clamp-1">{task.title}</h4>
                    
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {task.description}
                    </p>
                    
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-primary">
                        {formatTaskBudget({
                          budget_type: task.budget_type,
                          min_budget: task.min_budget,
                          max_budget: task.max_budget,
                          hourly_rate: task.hourly_rate,
                          estimated_hours: task.estimated_hours,
                        })}
                      </span>
                      
                      <div className="flex items-center gap-2 text-muted-foreground">
                        {task.location && (
                          <span className="flex items-center gap-0.5">
                            <MapPin className="h-3 w-3" />
                            <span className="truncate max-w-[60px]">{task.location.split(',')[0]}</span>
                          </span>
                        )}
                        <span className="flex items-center gap-0.5">
                          <Clock className="h-3 w-3" />
                          {formatDistanceToNow(new Date(task.created_at), { addSuffix: false })}
                        </span>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Heart, ArrowLeft, MapPin, Clock, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ResponsiveShell } from "@/components/layout/ResponsiveShell";
import { useFavoriteTasks } from "@/hooks/useFavoriteTasks";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";

const Favorites = () => {
  const navigate = useNavigate();
  const { favoriteTasks, isLoadingTasks, toggleFavorite, isPending } = useFavoriteTasks();
  
  return (
    <ResponsiveShell hideBottomNav>
      <div className="min-h-screen bg-background">
        {/* Mobile Header */}
        <div className="bg-background border-b border-border sticky top-0 z-10 lg:hidden">
          <div className="flex items-center gap-2 p-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="shrink-0 h-9 w-9"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <span className="text-base font-normal text-foreground">Favorites</span>
          </div>
        </div>

        {/* Desktop Header */}
        <div className="hidden lg:block border-b border-border bg-card px-6 py-4">
          <h1 className="text-2xl font-bold text-foreground">Favorites</h1>
          <p className="text-sm text-muted-foreground mt-1">Your saved tasks</p>
        </div>
        
        <main className="px-4 py-6 lg:px-6 lg:py-6">
          <div className="max-w-4xl mx-auto">
            {isLoadingTasks ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : favoriteTasks && favoriteTasks.length > 0 ? (
              <div className="space-y-3">
                {favoriteTasks.map((task) => (
                  <Card 
                    key={task.id} 
                    className="p-4 cursor-pointer hover:bg-accent/5 transition-colors"
                    onClick={() => navigate(`/tasks/${task.id}`)}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          {task.is_urgent && (
                            <Badge variant="destructive" className="text-xs">Urgent</Badge>
                          )}
                          <Badge variant="outline" className="text-xs capitalize">
                            {task.status?.replace(/_/g, ' ')}
                          </Badge>
                        </div>
                        <h3 className="font-semibold text-foreground truncate">{task.title}</h3>
                        <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                          {task.description}
                        </p>
                        <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                          {task.location && (
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5" />
                              {task.location}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {formatDistanceToNow(new Date(task.created_at), { addSuffix: true })}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <span className="font-bold text-foreground">
                          R{task.budget?.toLocaleString()}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-primary"
                          disabled={isPending}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavorite(task.id);
                          }}
                        >
                          <Heart className="h-5 w-5 fill-primary" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="p-12 text-center">
                <div className="flex justify-center mb-4">
                  <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
                    <Heart className="h-8 w-8 text-primary" />
                  </div>
                </div>
                <h3 className="text-lg font-semibold mb-2">No Favorites Yet</h3>
                <p className="text-muted-foreground">
                  Save your favorite tasks for quick access.
                </p>
                <Button 
                  className="mt-4" 
                  onClick={() => navigate('/discover')}
                >
                  Browse Tasks
                </Button>
              </Card>
            )}
          </div>
        </main>
      </div>
    </ResponsiveShell>
  );
};

export default Favorites;

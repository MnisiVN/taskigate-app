import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Heart, ArrowLeft, MapPin, Clock, Loader2, Star, User } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ResponsiveShell } from "@/components/layout/ResponsiveShell";
import { useFavoriteTasks } from "@/hooks/useFavoriteTasks";
import { useFavoriteTaskersList } from "@/hooks/useFavoriteTaskersList";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { formatDistanceToNow } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

const Favorites = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { favoriteTasks, isLoadingTasks, toggleFavorite, isPending } = useFavoriteTasks();
  const { favoriteTaskerIds, isLoading: isLoadingTaskerIds, toggleFavorite: toggleTaskerFavorite, isPending: isTaskerPending } = useFavoriteTaskersList();

  // Fetch full tasker profiles for favorites
  const { data: favoriteTaskers = [], isLoading: isLoadingTaskers } = useQuery({
    queryKey: ['favorite-taskers-profiles', favoriteTaskerIds],
    queryFn: async () => {
      if (!favoriteTaskerIds || favoriteTaskerIds.length === 0) return [];
      
      const { data, error } = await supabase
        .from('profiles')
        .select('user_id, first_name, last_name, avatar_url, rating, total_reviews, location, bio')
        .in('user_id', favoriteTaskerIds);
      
      if (error) throw error;
      return data || [];
    },
    enabled: favoriteTaskerIds.length > 0,
  });
  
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
          <p className="text-sm text-muted-foreground mt-1">Your saved tasks and taskers</p>
        </div>
        
        <main className="px-4 py-6 lg:px-6 lg:py-6">
          <div className="max-w-4xl mx-auto">
            <Tabs defaultValue="taskers" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="taskers" className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Taskers
                  {favoriteTaskerIds.length > 0 && (
                    <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                      {favoriteTaskerIds.length}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="tasks" className="flex items-center gap-2">
                  <Heart className="h-4 w-4" />
                  Tasks
                  {favoriteTasks && favoriteTasks.length > 0 && (
                    <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                      {favoriteTasks.length}
                    </Badge>
                  )}
                </TabsTrigger>
              </TabsList>

              {/* Taskers Tab */}
              <TabsContent value="taskers">
                {isLoadingTaskerIds || isLoadingTaskers ? (
                  <div className="flex justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : favoriteTaskers && favoriteTaskers.length > 0 ? (
                  <div className="space-y-3">
                    {favoriteTaskers.map((tasker) => (
                      <Card 
                        key={tasker.user_id} 
                        className="p-4 cursor-pointer hover:bg-accent/5 transition-colors"
                        onClick={() => navigate(`/taskers/${tasker.user_id}`)}
                      >
                        <div className="flex items-center gap-4">
                          <Avatar className="h-14 w-14 border-2 border-border">
                            <AvatarImage src={tasker.avatar_url || undefined} />
                            <AvatarFallback className="bg-primary/10 text-primary">
                              {tasker.first_name?.charAt(0)}{tasker.last_name?.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-foreground">
                              {tasker.first_name} {tasker.last_name}
                            </h3>
                            {tasker.location && (
                              <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
                                <MapPin className="h-3.5 w-3.5" />
                                {tasker.location}
                              </p>
                            )}
                            <div className="flex items-center gap-2 mt-1">
                              <div className="flex items-center gap-1">
                                <Star className="h-4 w-4 fill-warning text-warning" />
                                <span className="text-sm font-medium">{tasker.rating?.toFixed(1) || '0.0'}</span>
                              </div>
                              <span className="text-sm text-muted-foreground">
                                ({tasker.total_reviews || 0} reviews)
                              </span>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 shrink-0"
                            disabled={isTaskerPending}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleTaskerFavorite(tasker.user_id);
                            }}
                          >
                            <Heart className="h-5 w-5 fill-rose-500 text-rose-500" />
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <Card className="p-12 text-center">
                    <div className="flex justify-center mb-4">
                      <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
                        <User className="h-8 w-8 text-primary" />
                      </div>
                    </div>
                    <h3 className="text-lg font-semibold mb-2">No Favorite Taskers Yet</h3>
                    <p className="text-muted-foreground">
                      Save taskers you like for quick access.
                    </p>
                    <Button 
                      className="mt-4" 
                      onClick={() => navigate('/browse-taskers')}
                    >
                      Browse Taskers
                    </Button>
                  </Card>
                )}
              </TabsContent>

              {/* Tasks Tab */}
              <TabsContent value="tasks">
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
                    <h3 className="text-lg font-semibold mb-2">No Favorite Tasks Yet</h3>
                    <p className="text-muted-foreground">
                      Save tasks you're interested in for quick access.
                    </p>
                    <Button 
                      className="mt-4" 
                      onClick={() => navigate('/discover')}
                    >
                      Browse Tasks
                    </Button>
                  </Card>
                )}
              </TabsContent>
            </Tabs>
          </div>
        </main>
      </div>
    </ResponsiveShell>
  );
};

export default Favorites;

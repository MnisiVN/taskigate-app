import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export const useFavoriteTasks = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Fetch all favorite task IDs for the current user
  const { data: favoriteTaskIds = [], isLoading } = useQuery({
    queryKey: ['favorite-task-ids', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const { data, error } = await supabase
        .from('favorite_tasks')
        .select('task_id')
        .eq('user_id', user.id);
      
      if (error) throw error;
      return data.map(f => f.task_id);
    },
    enabled: !!user?.id,
  });

  // Fetch favorite tasks with full task details
  const { data: favoriteTasks = [], isLoading: isLoadingTasks } = useQuery({
    queryKey: ['favorite-tasks', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const { data: favorites, error: favError } = await supabase
        .from('favorite_tasks')
        .select('task_id, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (favError) throw favError;
      if (!favorites || favorites.length === 0) return [];

      const taskIds = favorites.map(f => f.task_id);
      
      const { data: tasks, error: tasksError } = await supabase
        .from('tasks')
        .select(`
          id,
          title,
          description,
          budget,
          location,
          status,
          created_at,
          is_urgent,
          category_slug
        `)
        .in('id', taskIds)
        .eq('status', 'open');
      
      if (tasksError) throw tasksError;
      return tasks || [];
    },
    enabled: !!user?.id,
  });

  // Add to favorites
  const addFavoriteMutation = useMutation({
    mutationFn: async (taskId: string) => {
      if (!user?.id) throw new Error('Must be logged in');
      
      const { error } = await supabase
        .from('favorite_tasks')
        .insert({ user_id: user.id, task_id: taskId });
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorite-task-ids'] });
      queryClient.invalidateQueries({ queryKey: ['favorite-tasks'] });
      toast.success('Added to favorites');
    },
    onError: () => {
      toast.error('Failed to add to favorites');
    }
  });

  // Remove from favorites
  const removeFavoriteMutation = useMutation({
    mutationFn: async (taskId: string) => {
      if (!user?.id) throw new Error('Must be logged in');
      
      const { error } = await supabase
        .from('favorite_tasks')
        .delete()
        .eq('user_id', user.id)
        .eq('task_id', taskId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorite-task-ids'] });
      queryClient.invalidateQueries({ queryKey: ['favorite-tasks'] });
      toast.success('Removed from favorites');
    },
    onError: () => {
      toast.error('Failed to remove from favorites');
    }
  });

  // Toggle favorite status
  const toggleFavorite = (taskId: string) => {
    if (favoriteTaskIds.includes(taskId)) {
      removeFavoriteMutation.mutate(taskId);
    } else {
      addFavoriteMutation.mutate(taskId);
    }
  };

  // Check if a task is favorited
  const isFavorite = (taskId: string) => favoriteTaskIds.includes(taskId);

  return {
    favoriteTaskIds,
    favoriteTasks,
    isLoading,
    isLoadingTasks,
    toggleFavorite,
    isFavorite,
    isPending: addFavoriteMutation.isPending || removeFavoriteMutation.isPending,
  };
};

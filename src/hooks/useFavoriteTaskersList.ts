import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export const useFavoriteTaskersList = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Fetch all favorite tasker IDs for the current user
  const { data: favoriteTaskerIds = [], isLoading } = useQuery({
    queryKey: ['favorite-tasker-ids', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const { data, error } = await supabase
        .from('favorite_taskers')
        .select('tasker_id')
        .eq('user_id', user.id);
      
      if (error) throw error;
      return data.map(f => f.tasker_id);
    },
    enabled: !!user?.id,
  });

  // Add to favorites
  const addFavoriteMutation = useMutation({
    mutationFn: async (taskerId: string) => {
      if (!user?.id) throw new Error('Must be logged in');
      
      const { error } = await supabase
        .from('favorite_taskers')
        .insert({ user_id: user.id, tasker_id: taskerId });
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorite-tasker-ids'] });
      toast.success('Added to favorites');
    },
    onError: () => {
      toast.error('Failed to add to favorites');
    }
  });

  // Remove from favorites
  const removeFavoriteMutation = useMutation({
    mutationFn: async (taskerId: string) => {
      if (!user?.id) throw new Error('Must be logged in');
      
      const { error } = await supabase
        .from('favorite_taskers')
        .delete()
        .eq('user_id', user.id)
        .eq('tasker_id', taskerId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorite-tasker-ids'] });
      toast.success('Removed from favorites');
    },
    onError: () => {
      toast.error('Failed to remove from favorites');
    }
  });

  // Toggle favorite status
  const toggleFavorite = (taskerId: string) => {
    if (favoriteTaskerIds.includes(taskerId)) {
      removeFavoriteMutation.mutate(taskerId);
    } else {
      addFavoriteMutation.mutate(taskerId);
    }
  };

  // Check if a tasker is favorited
  const isFavorite = (taskerId: string) => favoriteTaskerIds.includes(taskerId);

  return {
    favoriteTaskerIds,
    isLoading,
    toggleFavorite,
    isFavorite,
    isPending: addFavoriteMutation.isPending || removeFavoriteMutation.isPending,
  };
};

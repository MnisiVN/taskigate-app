import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const RECENTLY_VIEWED_KEY = "recently_viewed_tasks";
const MAX_ITEMS = 10;

export const useRecentlyViewed = () => {
  const [viewedIds, setViewedIds] = useState<string[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem(RECENTLY_VIEWED_KEY);
    if (stored) {
      try {
        setViewedIds(JSON.parse(stored));
      } catch (e) {
        console.error("Failed to parse recently viewed:", e);
      }
    }
  }, []);

  const addToRecentlyViewed = (taskId: string) => {
    setViewedIds(prev => {
      const filtered = prev.filter(id => id !== taskId);
      const updated = [taskId, ...filtered].slice(0, MAX_ITEMS);
      localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const { data: tasks, isLoading } = useQuery({
    queryKey: ["recently-viewed-tasks", viewedIds],
    queryFn: async () => {
      if (viewedIds.length === 0) return [];

      const { data, error } = await supabase
        .from("tasks")
        .select(`
          id,
          title,
          budget,
          location,
          category_slug,
          status,
          created_at
        `)
        .in("id", viewedIds)
        .limit(5);

      if (error) throw error;

      // Sort by the order in viewedIds
      return data?.sort((a, b) => 
        viewedIds.indexOf(a.id) - viewedIds.indexOf(b.id)
      ) || [];
    },
    enabled: viewedIds.length > 0,
    staleTime: 1000 * 60 * 2,
  });

  return {
    tasks: tasks || [],
    isLoading,
    addToRecentlyViewed,
    hasViewed: viewedIds.length > 0,
  };
};

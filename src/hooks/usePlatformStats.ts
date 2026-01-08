import { useQuery } from "@tanstack/react-query";

export interface PlatformStats {
  totalUsers: string;
  totalTaskers: number;
  completedTasks: number;
  tasksThisMonth: number;
  averageRating: number;
  totalReviews: number;
  serviceCategories: number;
  lastUpdated: string;
}

export const usePlatformStats = () => {
  return useQuery({
    queryKey: ["platform-stats"],
    queryFn: async (): Promise<PlatformStats> => {
      const response = await fetch(
        "https://vqtztogfvdelxgdbeepk.supabase.co/functions/v1/public-stats"
      );
      
      if (!response.ok) {
        throw new Error("Failed to fetch platform stats");
      }
      
      return response.json();
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000,
  });
};

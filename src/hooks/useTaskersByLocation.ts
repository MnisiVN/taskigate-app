import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface TaskerProfile {
  user_id: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  rating: number | null;
  total_reviews: number | null;
  kyc_status: string | null;
  location: string | null;
  service_areas: {
    location: string;
    subcategory_name: string;
  }[];
  skills_count: number;
}

export const useTaskersByLocation = (location?: string) => {
  return useQuery({
    queryKey: ["taskers-by-location", location],
    queryFn: async (): Promise<TaskerProfile[]> => {
      // First get taskers who have service areas in the location
      let query = supabase
        .from("tasker_service_areas")
        .select(`
          tasker_id,
          location,
          service_subcategories(name)
        `)
        .eq("is_active", true);

      // If location is provided, filter by it (partial match)
      if (location) {
        query = query.ilike("location", `%${location}%`);
      }

      const { data: serviceAreas, error: serviceAreasError } = await query;

      if (serviceAreasError) throw serviceAreasError;
      if (!serviceAreas || serviceAreas.length === 0) return [];

      // Get unique tasker IDs
      const taskerIds = [...new Set(serviceAreas.map((sa) => sa.tasker_id))];

      // Fetch tasker profiles
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("*")
        .in("user_id", taskerIds)
        .eq("role", "tasker");

      if (profilesError) throw profilesError;
      if (!profiles) return [];

      // Get skills count for each tasker
      const { data: skillsCounts } = await supabase
        .from("tasker_skills")
        .select("tasker_id")
        .in("tasker_id", taskerIds);

      const skillsCountMap = new Map<string, number>();
      skillsCounts?.forEach((skill) => {
        skillsCountMap.set(
          skill.tasker_id,
          (skillsCountMap.get(skill.tasker_id) || 0) + 1
        );
      });

      // Combine data
      return profiles.map((profile) => {
        const taskerServiceAreas = serviceAreas
          .filter((sa) => sa.tasker_id === profile.user_id)
          .map((sa) => ({
            location: sa.location,
            subcategory_name: (sa.service_subcategories as any)?.name || "",
          }));

        return {
          user_id: profile.user_id,
          first_name: profile.first_name,
          last_name: profile.last_name,
          avatar_url: profile.avatar_url,
          bio: profile.bio,
          rating: profile.rating,
          total_reviews: profile.total_reviews,
          kyc_status: profile.kyc_status,
          location: profile.location,
          service_areas: taskerServiceAreas,
          skills_count: skillsCountMap.get(profile.user_id) || 0,
        };
      });
    },
    enabled: true,
    staleTime: 5 * 60 * 1000,
  });
};

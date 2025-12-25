import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchLiveRatings } from "@/hooks/useLiveRatings";

interface AvailabilitySlot {
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_available: boolean;
}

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
  availability: AvailabilitySlot[];
  isAvailableNow: boolean;
  nextAvailable: string | null;
}

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const checkAvailability = (availability: AvailabilitySlot[]): { isAvailableNow: boolean; nextAvailable: string | null } => {
  const now = new Date();
  const currentDay = now.getDay();
  const currentTime = now.toTimeString().slice(0, 5); // HH:MM format

  // Check if available now
  const todaySlot = availability.find(
    (slot) => slot.day_of_week === currentDay && slot.is_available
  );

  if (todaySlot && currentTime >= todaySlot.start_time && currentTime <= todaySlot.end_time) {
    return { isAvailableNow: true, nextAvailable: null };
  }

  // Find next available slot
  for (let i = 0; i < 7; i++) {
    const checkDay = (currentDay + i) % 7;
    const daySlot = availability.find(
      (slot) => slot.day_of_week === checkDay && slot.is_available
    );

    if (daySlot) {
      // If it's today and the slot is later
      if (i === 0 && daySlot.start_time > currentTime) {
        return { isAvailableNow: false, nextAvailable: `Today at ${daySlot.start_time}` };
      }
      // If it's a future day
      if (i > 0) {
        return { isAvailableNow: false, nextAvailable: `${DAY_NAMES[checkDay]} at ${daySlot.start_time}` };
      }
    }
  }

  return { isAvailableNow: false, nextAvailable: null };
};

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

      // Get availability for each tasker
      const { data: availabilityData } = await supabase
        .from("tasker_availability")
        .select("tasker_id, day_of_week, start_time, end_time, is_available")
        .in("tasker_id", taskerIds);

      const availabilityMap = new Map<string, AvailabilitySlot[]>();
      availabilityData?.forEach((slot) => {
        const existing = availabilityMap.get(slot.tasker_id) || [];
        existing.push({
          day_of_week: slot.day_of_week,
          start_time: slot.start_time,
          end_time: slot.end_time,
          is_available: slot.is_available,
        });
        availabilityMap.set(slot.tasker_id, existing);
      });

      // Fetch live ratings for all taskers
      const liveRatings = await fetchLiveRatings(taskerIds);

      // Combine data
      return profiles.map((profile) => {
        const taskerServiceAreas = serviceAreas
          .filter((sa) => sa.tasker_id === profile.user_id)
          .map((sa) => ({
            location: sa.location,
            subcategory_name: (sa.service_subcategories as any)?.name || "",
          }));

        const availability = availabilityMap.get(profile.user_id) || [];
        const { isAvailableNow, nextAvailable } = checkAvailability(availability);
        const userRating = liveRatings[profile.user_id] || { rating: 0, totalReviews: 0 };

        return {
          user_id: profile.user_id,
          first_name: profile.first_name,
          last_name: profile.last_name,
          avatar_url: profile.avatar_url,
          bio: profile.bio,
          rating: userRating.rating,
          total_reviews: userRating.totalReviews,
          kyc_status: profile.kyc_status,
          location: profile.location,
          service_areas: taskerServiceAreas,
          skills_count: skillsCountMap.get(profile.user_id) || 0,
          availability,
          isAvailableNow,
          nextAvailable,
        };
      });
    },
    enabled: true,
    staleTime: 5 * 60 * 1000,
  });
};

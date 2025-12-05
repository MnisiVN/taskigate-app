import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface ProfileCompletion {
  percentage: number;
  items: {
    label: string;
    completed: boolean;
    weight: number;
  }[];
}

export const useProfileCompletion = (userId?: string) => {
  const [completion, setCompletion] = useState<ProfileCompletion | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    const fetchCompletion = async () => {
      try {
        setLoading(true);

        // Fetch all relevant data in parallel
        const [profileRes, skillsRes, areasRes, portfolioRes, availabilityRes] = await Promise.all([
          supabase
            .from('profiles')
            .select('first_name, last_name, phone, location, bio, avatar_url')
            .eq('user_id', userId)
            .single(),
          supabase
            .from('tasker_skills')
            .select('id')
            .eq('tasker_id', userId),
          supabase
            .from('tasker_service_areas')
            .select('id')
            .eq('tasker_id', userId)
            .eq('is_active', true),
          supabase
            .from('tasker_portfolio')
            .select('id')
            .eq('tasker_id', userId),
          supabase
            .from('tasker_availability')
            .select('id')
            .eq('tasker_id', userId),
        ]);

        const profile = profileRes.data;
        const skillsCount = skillsRes.data?.length || 0;
        const areasCount = areasRes.data?.length || 0;
        const portfolioCount = portfolioRes.data?.length || 0;
        const availabilityCount = availabilityRes.data?.length || 0;

        // Calculate completion items
        const hasBasicInfo = !!(
          profile?.first_name &&
          profile?.last_name &&
          profile?.phone &&
          profile?.location
        );
        const hasAvatar = !!profile?.avatar_url;
        const hasBio = !!(profile?.bio && profile.bio.length >= 20);
        const hasSkills = skillsCount >= 1;
        const hasServiceAreas = areasCount >= 1;
        const hasPortfolio = portfolioCount >= 1;
        const hasAvailability = availabilityCount >= 1;

        const items = [
          { label: 'Basic info (name, phone, location)', completed: hasBasicInfo, weight: 20 },
          { label: 'Profile picture', completed: hasAvatar, weight: 10 },
          { label: 'Bio (20+ characters)', completed: hasBio, weight: 10 },
          { label: 'At least 1 skill', completed: hasSkills, weight: 20 },
          { label: 'At least 1 service area', completed: hasServiceAreas, weight: 20 },
          { label: 'At least 1 portfolio item', completed: hasPortfolio, weight: 10 },
          { label: 'Availability set', completed: hasAvailability, weight: 10 },
        ];

        const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
        const completedWeight = items
          .filter((item) => item.completed)
          .reduce((sum, item) => sum + item.weight, 0);
        const percentage = Math.round((completedWeight / totalWeight) * 100);

        setCompletion({ percentage, items });
      } catch (error) {
        console.error('Error fetching profile completion:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchCompletion();
  }, [userId]);

  return { completion, loading };
};

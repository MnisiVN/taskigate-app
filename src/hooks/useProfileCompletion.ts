import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { CACHE_PROFILE_LONG } from '@/lib/cacheConfig';

interface ProfileCompletionItem {
  label: string;
  completed: boolean;
  weight: number;
  action?: string; // Route to navigate to complete this item
}

interface ProfileCompletion {
  percentage: number;
  items: ProfileCompletionItem[];
  isComplete: boolean;
}

export const useProfileCompletion = (userId?: string) => {
  const { data: completion = null, isLoading: loading } = useQuery({
    queryKey: ['profile-completion', userId],
    queryFn: async (): Promise<ProfileCompletion | null> => {
      if (!userId) return null;

      // Fetch all relevant data in parallel
      const [profileRes, skillsRes, areasRes, portfolioRes, availabilityRes, kycRes] = await Promise.all([
        supabase
          .from('profiles')
          .select('first_name, last_name, phone, location, bio, avatar_url, kyc_status')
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
        supabase
          .from('kyc_documents')
          .select('id, status')
          .eq('user_id', userId),
      ]);

      const profile = profileRes.data;
      const skillsCount = skillsRes.data?.length || 0;
      const areasCount = areasRes.data?.length || 0;
      const portfolioCount = portfolioRes.data?.length || 0;
      const availabilityCount = availabilityRes.data?.length || 0;
      const kycDocs = kycRes.data || [];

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
      
      // KYC is verified only if the user has submitted docs AND all are approved.
      // This avoids false-positives when profiles.kyc_status is accidentally marked verified.
      const hasKycDocs = kycDocs.length > 0;
      const allKycDocsApproved = hasKycDocs && kycDocs.every((d) => d.status === 'approved');
      const isKycVerified = allKycDocsApproved;
      
      // Determine KYC status for display
      const kycPending = kycDocs.some((d) => d.status === 'pending') || profile?.kyc_status === 'pending';

      const items: ProfileCompletionItem[] = [
        { label: 'Basic info (name, phone, location)', completed: hasBasicInfo, weight: 15, action: '/profile-page' },
        { label: 'Profile picture', completed: hasAvatar, weight: 10, action: '/profile-page' },
        { label: 'Bio (20+ characters)', completed: hasBio, weight: 10, action: '/profile-page' },
        { label: 'At least 1 skill', completed: hasSkills, weight: 15, action: '/tasker-onboarding' },
        { label: 'At least 1 service area', completed: hasServiceAreas, weight: 15, action: '/tasker-onboarding' },
        { label: 'At least 1 portfolio item', completed: hasPortfolio, weight: 10, action: '/tasker-onboarding' },
        { label: 'Availability set', completed: hasAvailability, weight: 10, action: '/tasker-onboarding' },
        { 
          label: isKycVerified ? 'Identity verified' : (kycPending ? 'Identity verification (pending)' : 'Identity verification'), 
          completed: isKycVerified, 
          weight: 15, 
          action: '/identity-verification' 
        },
      ];

      const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
      const completedWeight = items
        .filter((item) => item.completed)
        .reduce((sum, item) => sum + item.weight, 0);
      const percentage = Math.round((completedWeight / totalWeight) * 100);

      return { percentage, items, isComplete: percentage === 100 };
    },
    enabled: !!userId,
    ...CACHE_PROFILE_LONG,
    refetchOnWindowFocus: false,
  });

  return { completion, loading };
};

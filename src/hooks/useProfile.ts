import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { CACHE_PROFILE } from '@/lib/cacheConfig';
import { queryKeys } from '@/lib/queryKeys';

type Profile = Tables<'profiles'>;

export const useProfile = (userId?: string) => {
  const { data: profile, isLoading: loading, error: queryError } = useQuery({
    queryKey: queryKeys.profiles.byUser(userId!),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId!)
        .single();

      if (error) throw error;
      return data as Profile;
    },
    enabled: !!userId,
    ...CACHE_PROFILE,
  });

  const error = queryError ? (queryError instanceof Error ? queryError.message : 'Failed to fetch profile') : null;

  return { profile: profile ?? null, loading, error };
};

export const useTopTaskers = (limit = 10) => {
  const { data: taskers, isLoading: loading, error: queryError } = useQuery({
    queryKey: ['top-taskers', limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'tasker')
        .not('rating', 'is', null)
        .order('rating', { ascending: false })
        .order('total_reviews', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data as Profile[];
    },
    ...CACHE_PROFILE,
  });

  const error = queryError ? (queryError instanceof Error ? queryError.message : 'Failed to fetch taskers') : null;

  return { taskers: taskers ?? [], loading, error };
};

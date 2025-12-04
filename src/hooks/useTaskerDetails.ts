import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface TaskerSkill {
  id: string;
  experience_years: number | null;
  subcategory: {
    id: number;
    name: string;
    slug: string;
    category: {
      id: number;
      name: string;
      icon: string;
    };
  };
}

interface TaskerServiceArea {
  id: string;
  location: string;
  rate: number;
  pricing_type: string;
  currency: string;
  subcategory: {
    id: number;
    name: string;
    slug: string;
  };
}

interface TaskerPortfolio {
  id: string;
  image_url: string;
  title: string | null;
  description: string | null;
}

interface TaskerReview {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  rater: {
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
  };
  task_title?: string;
}

interface TaskerStats {
  completedTasks: number;
  totalEarnings: number;
  averageRating: number;
  totalReviews: number;
  responseRate: number;
  repeatClients: number;
}

export interface TaskerFullProfile {
  user_id: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  location: string | null;
  rating: number | null;
  total_reviews: number | null;
  kyc_status: string | null;
  user_type: string | null;
  created_at: string;
  skills: TaskerSkill[];
  serviceAreas: TaskerServiceArea[];
  portfolio: TaskerPortfolio[];
  reviews: TaskerReview[];
  stats: TaskerStats;
}

export const useTaskerDetails = (taskerId: string | undefined) => {
  return useQuery({
    queryKey: ['tasker-details', taskerId],
    queryFn: async (): Promise<TaskerFullProfile | null> => {
      if (!taskerId) return null;

      // Fetch basic profile
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', taskerId)
        .single();

      if (profileError) throw profileError;
      if (!profile) return null;

      // Fetch skills with subcategory and category info
      const { data: skills } = await supabase
        .from('tasker_skills')
        .select(`
          id,
          experience_years,
          subcategory:service_subcategories!inner (
            id,
            name,
            slug,
            category:service_categories!inner (
              id,
              name,
              icon
            )
          )
        `)
        .eq('tasker_id', taskerId);

      // Fetch service areas
      const { data: serviceAreas } = await supabase
        .from('tasker_service_areas')
        .select(`
          id,
          location,
          rate,
          pricing_type,
          currency,
          subcategory:service_subcategories!inner (
            id,
            name,
            slug
          )
        `)
        .eq('tasker_id', taskerId)
        .eq('is_active', true);

      // Fetch portfolio
      const { data: portfolio } = await supabase
        .from('tasker_portfolio')
        .select('*')
        .eq('tasker_id', taskerId)
        .order('created_at', { ascending: false });

      // Fetch reviews
      const { data: reviews } = await supabase
        .from('reviews')
        .select(`
          id,
          rating,
          comment,
          created_at,
          context_id,
          context_type,
          rater_id
        `)
        .eq('ratee_id', taskerId)
        .order('created_at', { ascending: false })
        .limit(10);

      // Fetch rater profiles separately
      const raterIds = [...new Set((reviews || []).map((r: any) => r.rater_id))];
      const { data: raterProfiles } = raterIds.length > 0 
        ? await supabase
            .from('profiles')
            .select('user_id, first_name, last_name, avatar_url')
            .in('user_id', raterIds)
        : { data: [] };
      
      const raterMap = new Map((raterProfiles || []).map((p: any) => [p.user_id, p]));

      // Fetch task titles for reviews
      const reviewsWithTasks = await Promise.all(
        (reviews || []).map(async (review: any) => {
          const rater = raterMap.get(review.rater_id) || { first_name: null, last_name: null, avatar_url: null };
          let task_title = undefined;
          if (review.context_type === 'task') {
            const { data: task } = await supabase
              .from('tasks')
              .select('title')
              .eq('id', review.context_id)
              .maybeSingle();
            task_title = task?.title;
          }
          return { ...review, rater, task_title };
        })
      );

      // Calculate stats
      const { data: completedTasks } = await supabase
        .from('tasks')
        .select('id, accepted_bid_id')
        .eq('status', 'completed')
        .not('accepted_bid_id', 'is', null);

      // Filter for tasks where this tasker was the accepted bidder
      let taskerCompletedCount = 0;
      if (completedTasks) {
        for (const task of completedTasks) {
          const { data: bid } = await supabase
            .from('bids')
            .select('tasker_id')
            .eq('id', task.accepted_bid_id!)
            .single();
          if (bid?.tasker_id === taskerId) {
            taskerCompletedCount++;
          }
        }
      }

      // Get unique clients count (for repeat clients) and all bids for response rate
      const { data: allBids } = await supabase
        .from('bids')
        .select('task_id, status')
        .eq('tasker_id', taskerId);

      const acceptedBids = allBids?.filter(b => b.status === 'accepted') || [];
      const uniqueClients = new Set<string>();
      const clientCounts: Record<string, number> = {};
      
      if (acceptedBids.length > 0) {
        for (const bid of acceptedBids) {
          const { data: task } = await supabase
            .from('tasks')
            .select('client_id')
            .eq('id', bid.task_id)
            .single();
          if (task?.client_id) {
            uniqueClients.add(task.client_id);
            clientCounts[task.client_id] = (clientCounts[task.client_id] || 0) + 1;
          }
        }
      }

      const repeatClients = Object.values(clientCounts).filter(count => count > 1).length;

      // Calculate response rate: percentage of bids made that weren't withdrawn
      const totalBids = allBids?.length || 0;
      const activeBids = allBids?.filter(b => b.status !== 'withdrawn').length || 0;
      const responseRate = totalBids > 0 ? Math.round((activeBids / totalBids) * 100) : 100;

      // Calculate actual average rating from reviews
      const actualTotalReviews = reviews?.length || 0;
      const actualAverageRating = actualTotalReviews > 0 
        ? (reviews || []).reduce((sum: number, r: any) => sum + r.rating, 0) / actualTotalReviews 
        : 0;

      const stats: TaskerStats = {
        completedTasks: taskerCompletedCount,
        totalEarnings: 0,
        averageRating: actualAverageRating,
        totalReviews: actualTotalReviews,
        responseRate,
        repeatClients,
      };

      return {
        ...profile,
        skills: (skills || []).map((s: any) => ({
          id: s.id,
          experience_years: s.experience_years,
          subcategory: {
            id: s.subcategory.id,
            name: s.subcategory.name,
            slug: s.subcategory.slug,
            category: s.subcategory.category,
          },
        })),
        serviceAreas: (serviceAreas || []).map((sa: any) => ({
          id: sa.id,
          location: sa.location,
          rate: sa.rate,
          pricing_type: sa.pricing_type,
          currency: sa.currency,
          subcategory: sa.subcategory,
        })),
        portfolio: portfolio || [],
        reviews: reviewsWithTasks.map((r: any) => ({
          id: r.id,
          rating: r.rating,
          comment: r.comment,
          created_at: r.created_at,
          rater: r.rater,
          task_title: r.task_title,
        })),
        stats,
      };
    },
    enabled: !!taskerId,
    staleTime: 5 * 60 * 1000,
  });
};

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { CACHE_PROFILE } from "@/lib/cacheConfig";
import { queryKeys } from "@/lib/queryKeys";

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
    queryKey: queryKeys.tasker.details(taskerId || ''),
    queryFn: async (): Promise<TaskerFullProfile | null> => {
      if (!taskerId) return null;

      // Fetch all data in parallel for efficiency
      const [
        profileResult,
        skillsResult,
        serviceAreasResult,
        portfolioResult,
        reviewsResult,
        bidsResult,
      ] = await Promise.all([
        // Basic profile
        supabase
          .from('profiles')
          .select('*')
          .eq('user_id', taskerId)
          .single(),
        
        // Skills with subcategory and category info
        supabase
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
          .eq('tasker_id', taskerId),
        
        // Service areas
        supabase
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
          .eq('is_active', true),
        
        // Portfolio
        supabase
          .from('tasker_portfolio')
          .select('*')
          .eq('tasker_id', taskerId)
          .order('created_at', { ascending: false }),
        
        // Reviews
        supabase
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
          .limit(10),
        
        // All bids by this tasker (for stats calculation)
        supabase
          .from('bids')
          .select('id, task_id, status')
          .eq('tasker_id', taskerId),
      ]);

      if (profileResult.error) throw profileResult.error;
      if (!profileResult.data) return null;

      const profile = profileResult.data;
      const skills = skillsResult.data || [];
      const serviceAreas = serviceAreasResult.data || [];
      const portfolio = portfolioResult.data || [];
      const reviews = reviewsResult.data || [];
      const allBids = bidsResult.data || [];

      // Batch fetch rater profiles and task titles
      const raterIds = [...new Set(reviews.map((r: any) => r.rater_id))];
      const taskContextIds = reviews
        .filter((r: any) => r.context_type === 'task')
        .map((r: any) => r.context_id);
      
      const acceptedBidIds = allBids
        .filter(b => b.status === 'accepted')
        .map(b => b.id);

      // Parallel fetch for raters, task titles, and completed tasks count
      const [raterProfilesResult, taskTitlesResult, completedTasksResult, acceptedBidTasksResult] = await Promise.all([
        // Rater profiles
        raterIds.length > 0 
          ? supabase
              .from('profiles')
              .select('user_id, first_name, last_name, avatar_url')
              .in('user_id', raterIds)
          : Promise.resolve({ data: [] }),
        
        // Task titles for reviews
        taskContextIds.length > 0
          ? supabase
              .from('tasks')
              .select('id, title')
              .in('id', taskContextIds)
          : Promise.resolve({ data: [] }),
        
        // Count completed tasks where this tasker was the accepted bidder (efficient join)
        supabase
          .from('tasks')
          .select('id')
          .eq('status', 'completed')
          .in('accepted_bid_id', allBids.filter(b => b.status === 'accepted').map(b => b.id)),
        
        // Get client_ids for accepted bids in one query
        acceptedBidIds.length > 0
          ? supabase
              .from('tasks')
              .select('id, client_id')
              .in('id', allBids.filter(b => b.status === 'accepted').map(b => b.task_id))
          : Promise.resolve({ data: [] }),
      ]);

      // Build lookup maps
      const raterMap = new Map((raterProfilesResult.data || []).map((p: any) => [p.user_id, p]));
      const taskTitleMap = new Map((taskTitlesResult.data || []).map((t: any) => [t.id, t.title]));
      const acceptedTasksClientMap = new Map((acceptedBidTasksResult.data || []).map((t: any) => [t.id, t.client_id]));

      // Map reviews with rater info and task titles
      const reviewsWithDetails = reviews.map((review: any) => {
        const rater = raterMap.get(review.rater_id) || { first_name: null, last_name: null, avatar_url: null };
        const task_title = review.context_type === 'task' ? taskTitleMap.get(review.context_id) : undefined;
        return { ...review, rater, task_title };
      });

      // Calculate stats
      const taskerCompletedCount = completedTasksResult.data?.length || 0;

      // Calculate repeat clients
      const clientCounts: Record<string, number> = {};
      const acceptedBids = allBids.filter(b => b.status === 'accepted');
      
      for (const bid of acceptedBids) {
        const clientId = acceptedTasksClientMap.get(bid.task_id);
        if (clientId) {
          clientCounts[clientId] = (clientCounts[clientId] || 0) + 1;
        }
      }
      const repeatClients = Object.values(clientCounts).filter(count => count > 1).length;

      // Calculate response rate
      const totalBids = allBids.length;
      const activeBids = allBids.filter(b => b.status !== 'withdrawn').length;
      const responseRate = totalBids > 0 ? Math.round((activeBids / totalBids) * 100) : 100;

      // Calculate actual average rating from reviews
      const actualTotalReviews = reviews.length;
      const actualAverageRating = actualTotalReviews > 0 
        ? reviews.reduce((sum: number, r: any) => sum + r.rating, 0) / actualTotalReviews 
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
        skills: skills.map((s: any) => ({
          id: s.id,
          experience_years: s.experience_years,
          subcategory: {
            id: s.subcategory.id,
            name: s.subcategory.name,
            slug: s.subcategory.slug,
            category: s.subcategory.category,
          },
        })),
        serviceAreas: serviceAreas.map((sa: any) => ({
          id: sa.id,
          location: sa.location,
          rate: sa.rate,
          pricing_type: sa.pricing_type,
          currency: sa.currency,
          subcategory: sa.subcategory,
        })),
        portfolio: portfolio,
        reviews: reviewsWithDetails.map((r: any) => ({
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
    ...CACHE_PROFILE,
  });
};

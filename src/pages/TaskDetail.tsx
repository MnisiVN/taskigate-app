import { useParams, useNavigate } from "react-router-dom";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TaskDetailsRevamped } from "@/components/task-details-revamped";
import { TaskDetailsSkeleton } from "@/components/TaskDetailsSkeleton";
import { formatDistanceToNow } from "date-fns";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatName, formatTaskBudget } from "@/lib/utils";
import { ResponsiveShell } from "@/components/layout/ResponsiveShell";
import { CACHE_TASK } from "@/lib/cacheConfig";

export default function TaskDetailsPage() {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();

  const { data: task, isLoading, error } = useQuery({
    queryKey: ["tasks", taskId],
    queryFn: async () => {
      if (!taskId) throw new Error("Task ID is required");

      const { data, error } = await supabase
        .from("tasks")
        .select(`
          *,
          service_subcategories:category_slug (
            name
          )
        `)
        .eq("id", taskId)
        .single();

      if (error) throw error;
      if (!data) throw new Error("Task not found");

      // Fetch client profile separately using RPC to avoid RLS join issues
      const { data: clientProfileData, error: profileError } = await supabase
        .rpc('get_public_profile', { profile_user_id: data.client_id });
      
      if (profileError) {
        console.error('Error fetching client profile:', profileError);
      }
      
      const clientProfile = clientProfileData?.[0] || null;

      // Get bid count
      const { data: bidData } = await supabase
        .rpc('get_task_bid_count', { task_uuid: taskId });
      const bidCount = bidData || 0;

      // Get accepted bid if exists
      const acceptedBid = data.accepted_bid_id 
        ? await supabase
            .from('bids')
            .select('amount')
            .eq('id', data.accepted_bid_id)
            .single()
        : null;

      const acceptedBidAmount = acceptedBid?.data?.amount ?? null;

      // Format original budget (without accepted amount) for display
      const originalBudget = formatTaskBudget({
        budget: data.budget,
        budget_type: data.budget_type,
        min_budget: data.min_budget,
        max_budget: data.max_budget,
        hourly_rate: data.hourly_rate,
        estimated_hours: data.estimated_hours,
      });

      // Format display budget (uses accepted amount if available)
      const budgetDisplay = formatTaskBudget({
        budget: data.budget,
        budget_type: data.budget_type,
        min_budget: data.min_budget,
        max_budget: data.max_budget,
        hourly_rate: data.hourly_rate,
        estimated_hours: data.estimated_hours,
      }, acceptedBidAmount);

      // Get requirements from database
      const requirements = data.requirements || [];

      return {
        id: data.id,
        title: data.title,
        description: data.description,
        budget: budgetDisplay,
        originalBudget: originalBudget,
        acceptedBidAmount: acceptedBidAmount,
        location: data.location || 'Not specified',
        category: data.service_subcategories?.name || data.category || 'General',
        categorySlug: data.category_slug || undefined,
        timeAgo: formatDistanceToNow(new Date(data.created_at), { addSuffix: true }),
        bids: bidCount,
        isRemote: data.location_type === 'remote',
        isUrgent: data.is_urgent || false,
        status: data.status,
        client_id: data.client_id,
        postedBy: {
          name: clientProfile
            ? formatName(clientProfile.first_name, clientProfile.last_name)
            : 'Anonymous',
          avatar: clientProfile?.avatar_url || '',
          rating: clientProfile?.rating || null,
          reviewCount: clientProfile?.total_reviews || 0,
          location: clientProfile?.location || null,
          memberSince: clientProfile?.created_at || null,
        },
        photos: data.attachments || [],
        requirements: requirements.length > 0 ? requirements : undefined,
        completion_evidence: data.completion_evidence as any,
        updated_at: data.updated_at,
        completion_requested_at: data.completion_requested_at || undefined,
        // New timing fields
        dateOption: data.date_option || null,
        specificDate: data.specific_date || null,
        hasPreferredTime: data.has_preferred_time || false,
        preferredTime: data.preferred_time || null,
        // Budget details for display
        budgetType: data.budget_type || null,
        rawBudget: data.budget,
        minBudget: data.min_budget || null,
        maxBudget: data.max_budget || null,
        hourlyRate: data.hourly_rate || null,
        estimatedHours: data.estimated_hours || null,
        createdAt: data.created_at,
      };
    },
    enabled: !!taskId,
    ...CACHE_TASK,
    placeholderData: keepPreviousData,
  });

  if (isLoading) {
    return (
      <ResponsiveShell hideBottomNav>
        <TaskDetailsSkeleton onBack={() => navigate(-1)} />
      </ResponsiveShell>
    );
  }

  if (error || !task) {
    return (
      <ResponsiveShell hideBottomNav>
        <div className="min-h-screen bg-background">
          <div className="sticky top-0 z-40 bg-card border-b border-border">
            <div className="flex items-center h-14 px-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(-1)}
                className="h-9 w-9"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </div>
          </div>
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center">
              <h2 className="text-2xl font-semibold mb-2">Task not found</h2>
              <p className="text-muted-foreground mb-4">The task you're looking for doesn't exist or has been removed.</p>
              <button 
                onClick={() => navigate(-1)}
                className="text-primary hover:underline"
              >
                Go back
              </button>
            </div>
          </div>
        </div>
      </ResponsiveShell>
    );
  }

  return (
    <ResponsiveShell hideBottomNav>
      <TaskDetailsRevamped task={task} onBack={() => navigate(-1)} />
    </ResponsiveShell>
  );
}

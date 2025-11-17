import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TaskDetails } from "@/components/TaskDetails";
import { TaskDetailsSkeleton } from "@/components/TaskDetailsSkeleton";
import { Header } from "@/components/Header";
import { formatDistanceToNow } from "date-fns";

export default function TaskDetailsPage() {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();

  const { data: task, isLoading, error } = useQuery({
    queryKey: ["task-details", taskId],
    queryFn: async () => {
      if (!taskId) throw new Error("Task ID is required");

      const { data, error } = await supabase
        .from("tasks")
        .select(`
          *,
          profiles:client_id (
            first_name,
            last_name,
            avatar_url
          )
        `)
        .eq("id", taskId)
        .single();

      if (error) throw error;
      if (!data) throw new Error("Task not found");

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

      // Format budget display
      let budgetDisplay = '';
      if (data.budget_type === 'fixed') {
        budgetDisplay = `R${data.budget}`;
      } else if (data.min_budget && data.max_budget) {
        budgetDisplay = `R${data.min_budget} - R${data.max_budget}`;
      } else {
        budgetDisplay = `R${data.budget}`;
      }

      // TODO: Add requirements field to tasks table
      // For now, we'll parse from description or use placeholder
      const requirements: string[] = [];
      
      // Generate map URL for static map preview (can be replaced with actual map service)
      const mapUrl = data.location && data.location !== 'Not specified'
        ? `https://api.mapbox.com/styles/v1/mapbox/light-v11/static/pin-s+3b82f6(${encodeURIComponent(data.location || '')})/auto/600x200@2x?access_token=YOUR_MAPBOX_TOKEN`
        : undefined;

      return {
        id: data.id,
        title: data.title,
        description: data.description,
        budget: budgetDisplay,
        location: data.location || 'Not specified',
        category: data.category || 'General',
        timeAgo: formatDistanceToNow(new Date(data.created_at), { addSuffix: true }),
        bids: bidCount,
        isRemote: data.location_type === 'remote',
        status: data.status,
        client_id: data.client_id,
        postedBy: {
          name: data.profiles 
            ? `${data.profiles.first_name || ''} ${data.profiles.last_name || ''}`.trim() || 'Anonymous'
            : 'Anonymous',
          avatar: data.profiles?.avatar_url || '',
        },
        photos: data.attachments || [],
        requirements: requirements.length > 0 ? requirements : undefined,
        mapUrl: mapUrl,
        completion_evidence: data.completion_evidence as any,
        updated_at: data.updated_at,
        completion_requested_at: data.completion_requested_at || undefined,
      };
    },
    enabled: !!taskId,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <TaskDetailsSkeleton />
        </div>
      </div>
    );
  }

  if (error || !task) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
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
    );
  }

  return <TaskDetails task={task} onBack={() => navigate('/my-tasks')} />;
}

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing authorization header" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: { Authorization: authHeader },
      },
    });

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError) {
      console.error('❌ Auth error:', userError);
      return new Response(JSON.stringify({ error: "Authentication failed", details: userError.message }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    
    if (!user) {
      console.error('❌ No user found after auth');
      return new Response(JSON.stringify({ error: "User not found" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log('✅ User authenticated:', user.id);

    const { taskIds } = await req.json();
    console.log('📥 Received task IDs for scoring:', taskIds);
    
    if (!Array.isArray(taskIds) || taskIds.length === 0) {
      console.log('⚠️ No task IDs provided');
      return new Response(JSON.stringify({ scores: {} }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get tasker profile
    const { data: profile } = await supabase
      .from("profiles")
      .select("bio, rating, total_reviews")
      .eq("user_id", user.id)
      .single();

    // Get tasker's completed tasks for category history
    const { data: completedBids } = await supabase
      .from("bids")
      .select("task_id")
      .eq("tasker_id", user.id)
      .eq("status", "accepted");

    const completedTaskIds = completedBids?.map(b => b.task_id) || [];

    let workHistory: Array<{ title: string; category: string | null; description: string }> = [];
    if (completedTaskIds.length > 0) {
      const { data: pastTasks } = await supabase
        .from("tasks")
        .select("title, category, description")
        .in("id", completedTaskIds)
        .eq("status", "completed")
        .limit(10);
      workHistory = pastTasks || [];
    }

    // Get tasks to score with all needed fields
    const { data: tasks } = await supabase
      .from("tasks")
      .select("id, title, description, category, budget, is_urgent, created_at")
      .in("id", taskIds);

    if (!tasks || tasks.length === 0) {
      return new Response(JSON.stringify({ scores: {} }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get bid counts for each task
    const { data: bidCounts } = await supabase
      .from("bids")
      .select("task_id")
      .in("task_id", taskIds);

    const bidCountMap: Record<string, number> = {};
    if (bidCounts) {
      for (const bid of bidCounts) {
        bidCountMap[bid.task_id] = (bidCountMap[bid.task_id] || 0) + 1;
      }
    }

    // Scoring algorithm
    const scores: Record<string, number> = {};
    const taskerCategories = new Set(workHistory.map(t => t.category?.toLowerCase()));
    const now = new Date();
    
    for (const task of tasks) {
      let score = 0;
      
      // Category match (30 points)
      const taskCategory = task.category?.toLowerCase() || '';
      if (taskerCategories.has(taskCategory)) {
        score += 30;
      } else if (workHistory.length === 0) {
        // New taskers get 15 points for any task
        score += 15;
      }
      
      // Budget appropriateness (20 points)
      const budget = Number(task.budget);
      if (budget > 0) {
        if (budget >= 500) score += 20;
        else if (budget >= 200) score += 15;
        else if (budget >= 100) score += 10;
        else score += 5;
      }
      
      // Profile quality bonus (20 points)
      if (profile?.bio) score += 5;
      if (profile?.rating && profile.rating >= 4) score += 10;
      if (profile?.total_reviews && profile.total_reviews >= 5) score += 5;
      
      // Urgency bonus (15 points)
      if (task.is_urgent) {
        score += 15;
      }
      
      // Bid competition (10 points) - fewer bids = higher score
      const bidCount = bidCountMap[task.id] || 0;
      if (bidCount === 0) score += 10;
      else if (bidCount <= 2) score += 7;
      else if (bidCount <= 5) score += 4;
      
      // Task recency (5 points) - newer tasks score higher
      const createdAt = new Date(task.created_at);
      const hoursOld = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);
      if (hoursOld <= 24) score += 5;
      else if (hoursOld <= 72) score += 3;
      else if (hoursOld <= 168) score += 1;
      
      scores[task.id] = Math.min(100, score);
    }

    console.log('✅ Calculated scores:', scores);

    return new Response(JSON.stringify({ scores }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error scoring tasks:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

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
    
    // Create client with user's auth header for proper JWT validation
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: { Authorization: authHeader },
      },
    });

    // Get the authenticated user (JWT is already verified by Supabase edge function runtime)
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

    // Get tasker profile with work history
    const { data: profile } = await supabase
      .from("profiles")
      .select("bio, location, rating, total_reviews")
      .eq("user_id", user.id)
      .single();

    // Get tasker's completed tasks for context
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

    // Get tasks to score
    const { data: tasks } = await supabase
      .from("tasks")
      .select("id, title, description, category, location, budget")
      .in("id", taskIds);

    if (!tasks || tasks.length === 0) {
      return new Response(JSON.stringify({ scores: {} }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Simple algorithmic scoring (no AI costs)
    const scores: Record<string, number> = {};
    
    const taskerCategories = new Set(workHistory.map(t => t.category?.toLowerCase()));
    const taskerLocation = profile?.location?.toLowerCase() || '';
    
    for (const task of tasks) {
      let score = 0;
      
      // Category match (40 points)
      const taskCategory = task.category?.toLowerCase() || '';
      if (taskerCategories.has(taskCategory)) {
        score += 40;
      } else if (workHistory.length === 0) {
        // New taskers get 20 points for any task
        score += 20;
      }
      
      // Location match (20 points)
      const taskLocation = task.location?.toLowerCase() || '';
      if (taskLocation && taskerLocation) {
        if (taskLocation === taskerLocation) {
          score += 20;
        } else if (taskLocation.includes(taskerLocation) || taskerLocation.includes(taskLocation)) {
          score += 10;
        }
      } else if (!taskLocation || taskLocation.includes('remote')) {
        score += 15; // Remote tasks get partial points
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

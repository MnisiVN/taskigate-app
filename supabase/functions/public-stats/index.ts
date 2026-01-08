import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch all stats in parallel
    const [
      usersResult,
      taskersResult,
      completedTasksResult,
      monthlyTasksResult,
      reviewsResult,
      categoriesResult,
    ] = await Promise.all([
      // Total registered users
      supabase.from("profiles").select("*", { count: "exact", head: true }),

      // Active verified taskers
      supabase
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .eq("role", "tasker")
        .eq("kyc_status", "verified"),

      // Total completed tasks
      supabase
        .from("tasks")
        .select("*", { count: "exact", head: true })
        .eq("status", "completed"),

      // Tasks completed this month
      supabase
        .from("tasks")
        .select("*", { count: "exact", head: true })
        .eq("status", "completed")
        .gte("updated_at", new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()),

      // Reviews for average rating
      supabase.from("reviews").select("rating"),

      // Active service categories
      supabase
        .from("service_categories")
        .select("*", { count: "exact", head: true })
        .eq("is_active", true),
    ]);

    // Calculate average rating
    const reviews = reviewsResult.data || [];
    const averageRating =
      reviews.length > 0
        ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
        : "0.0";

    // Round user count to nearest 10 for privacy
    const totalUsers = usersResult.count || 0;
    const roundedUsers = Math.floor(totalUsers / 10) * 10;

    const stats = {
      totalUsers: roundedUsers > 0 ? `${roundedUsers}+` : "0",
      totalTaskers: taskersResult.count || 0,
      completedTasks: completedTasksResult.count || 0,
      tasksThisMonth: monthlyTasksResult.count || 0,
      averageRating: parseFloat(averageRating),
      totalReviews: reviews.length,
      serviceCategories: categoriesResult.count || 0,
      lastUpdated: new Date().toISOString(),
    };

    return new Response(JSON.stringify(stats), {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=300", // 5 minute cache
      },
    });
  } catch (error) {
    console.error("Error fetching platform stats:", error);
    return new Response(
      JSON.stringify({ error: "Failed to fetch platform statistics" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

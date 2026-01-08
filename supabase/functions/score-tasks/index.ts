import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// 450-point comprehensive scoring system
// Location Match: 120 points (biggest driver)
// Category/Skills Match: 80 points
// Tier Level Bonus: 50 points (rewards top performers)
// Urgency: 50 points
// Competition Level: 40 points
// Task Quality: 30 points
// Budget Fit: 25 points
// Tasker Profile Bonus: 20 points
// Recency: 15 points
// Client Trust Score: 10 points
// Invited Task Bonus: 10 points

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
    if (userError || !user) {
      console.error('❌ Auth error:', userError);
      return new Response(JSON.stringify({ error: "Authentication failed" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log('✅ User authenticated:', user.id);

    const { taskIds, taskerLocation, taskerServiceAreas, taskerSkills } = await req.json();
    console.log('📥 Received task IDs for scoring:', taskIds?.length || 0);
    console.log('📍 Tasker location:', taskerLocation);
    console.log('🛠️ Tasker skills count:', taskerSkills?.length || 0);
    console.log('📌 Service areas count:', taskerServiceAreas?.length || 0);
    
    if (!Array.isArray(taskIds) || taskIds.length === 0) {
      return new Response(JSON.stringify({ scores: {} }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get tasker profile
    const { data: profile } = await supabase
      .from("profiles")
      .select("bio, rating, total_reviews, location")
      .eq("user_id", user.id)
      .single();

    // Get tasker's wallet for 90-day earnings (tier calculation)
    const { data: wallet } = await supabase
      .from("wallets")
      .select("id")
      .eq("user_id", user.id)
      .single();

    let earnings90Days = 0;
    if (wallet) {
      const ninetyDaysAgo = new Date();
      ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
      
      const { data: ledgerEntries } = await supabase
        .from("wallet_ledger")
        .select("amount")
        .eq("wallet_id", wallet.id)
        .eq("status", "posted")
        .eq("direction", "IN")
        .in("type", ["release", "top_up", "refund"])
        .gte("occurred_at", ninetyDaysAgo.toISOString());
      
      earnings90Days = ledgerEntries?.reduce((sum, entry) => sum + Math.abs(Number(entry.amount || 0)), 0) || 0;
    }
    
    // Determine tier from 90-day earnings
    let taskerTier = "buffalo";
    if (earnings90Days >= 75000) taskerTier = "lion";
    else if (earnings90Days >= 35000) taskerTier = "elephant";
    else if (earnings90Days >= 15000) taskerTier = "leopard";
    else if (earnings90Days >= 5000) taskerTier = "rhino";
    
    const tierPoints: Record<string, number> = {
      lion: 50,
      elephant: 40,
      leopard: 30,
      rhino: 20,
      buffalo: 10,
    };
    const taskerTierScore = tierPoints[taskerTier];
    console.log('🏆 Tasker tier:', taskerTier, '| 90-day earnings:', earnings90Days, '| Tier score:', taskerTierScore);

    // Get tasker's completed tasks for category history
    const { data: completedBids } = await supabase
      .from("bids")
      .select("task_id")
      .eq("tasker_id", user.id)
      .eq("status", "accepted");

    const completedTaskIds = completedBids?.map(b => b.task_id) || [];

    let workHistory: Array<{ title: string; category: string | null; category_slug: string | null; description: string }> = [];
    if (completedTaskIds.length > 0) {
      const { data: pastTasks } = await supabase
        .from("tasks")
        .select("title, category, category_slug, description")
        .in("id", completedTaskIds)
        .eq("status", "completed")
        .limit(20);
      workHistory = pastTasks || [];
    }

    // Get tasks to score with all needed fields including client info
    const { data: tasks } = await supabase
      .from("tasks")
      .select(`
        id, title, description, category, category_slug, budget, is_urgent, created_at, location, location_type, preferred_tasker_id,
        profiles:client_id (rating, total_reviews, kyc_status)
      `)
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

    // Build sets for matching
    const taskerCategorySlugs = new Set(workHistory.map(t => t.category_slug?.toLowerCase()).filter(Boolean));
    const taskerCategories = new Set(workHistory.map(t => t.category?.toLowerCase()).filter(Boolean));
    const taskerSkillSlugs = new Set((taskerSkills || []).map((s: any) => s.subcategory_slug?.toLowerCase()).filter(Boolean));
    const taskerSkillIds = new Set((taskerSkills || []).map((s: any) => s.subcategory_id));
    const taskerServiceAreaLocations = new Set((taskerServiceAreas || []).map((a: any) => a.location?.toLowerCase()).filter(Boolean));
    const taskerServiceAreaSubcategories = new Set((taskerServiceAreas || []).map((a: any) => a.subcategory_id));
    
    const taskerLoc = (taskerLocation || profile?.location || '').toLowerCase();
    const now = new Date();
    
    // Scoring
    const scores: Record<string, number> = {};
    const scoreBreakdowns: Record<string, any> = {};
    
    for (const task of tasks) {
      let score = 0;
      const breakdown: Record<string, number> = {};
      
      const taskLoc = (task.location || '').toLowerCase();
      const taskCategorySlug = task.category_slug?.toLowerCase() || '';
      const taskCategory = task.category?.toLowerCase() || '';
      const isRemote = task.location_type === 'remote' || !task.location;
      
      // ============================================
      // 1. LOCATION MATCH (120 points max)
      // ============================================
      let locationScore = 0;
      
      // Exact location match (city/suburb)
      if (taskLoc && taskerLoc && taskLoc === taskerLoc) {
        locationScore = 120;
      }
      // Service area match
      else if (taskLoc && taskerServiceAreaLocations.has(taskLoc)) {
        locationScore = 100;
      }
      // Partial location match (same city/region prefix)
      else if (taskLoc && taskerLoc && (
        taskLoc.includes(taskerLoc) || 
        taskerLoc.includes(taskLoc) ||
        taskLoc.split(',')[0]?.trim() === taskerLoc.split(',')[0]?.trim()
      )) {
        locationScore = 80;
      }
      // Check if any service area is in the same region
      else if (taskLoc) {
        const taskCity = taskLoc.split(',')[0]?.trim();
        for (const area of (taskerServiceAreas || [])) {
          const areaCity = area.location?.toLowerCase().split(',')[0]?.trim();
          if (taskCity && areaCity && (taskCity === areaCity || taskCity.includes(areaCity) || areaCity.includes(taskCity))) {
            locationScore = 60;
            break;
          }
        }
      }
      // Remote tasks - available to everyone
      if (isRemote) {
        locationScore = Math.max(locationScore, 40); // Remote tasks get baseline 40 points
      }
      
      breakdown.location = locationScore;
      score += locationScore;
      
      // ============================================
      // 2. CATEGORY/SKILLS MATCH (80 points max)
      // ============================================
      let categoryScore = 0;
      
      // Exact skill match via tasker_skills
      if (taskCategorySlug && taskerSkillSlugs.has(taskCategorySlug)) {
        categoryScore = 80;
      }
      // Service area subcategory match
      else if (taskerServiceAreaSubcategories.size > 0) {
        // Need to check if task's category matches any service area subcategory
        // This requires additional lookup which we'll approximate
        if (taskCategorySlug && taskerCategorySlugs.has(taskCategorySlug)) {
          categoryScore = 70;
        }
      }
      // Work history category match
      else if (taskCategorySlug && taskerCategorySlugs.has(taskCategorySlug)) {
        categoryScore = 60;
      }
      else if (taskCategory && taskerCategories.has(taskCategory)) {
        categoryScore = 50;
      }
      // New taskers with no history get partial credit
      else if (workHistory.length === 0 && (taskerSkills || []).length === 0) {
        categoryScore = 25;
      }
      
      breakdown.category = categoryScore;
      score += categoryScore;
      
      // ============================================
      // 3. TIER LEVEL BONUS (50 points max)
      // ============================================
      // Higher tier taskers get priority in recommendations
      breakdown.tier = taskerTierScore;
      score += taskerTierScore;
      
      // ============================================
      // 4. URGENCY BONUS (50 points max)
      // ============================================
      let urgencyScore = 0;
      if (task.is_urgent) {
        urgencyScore = 50;
      }
      breakdown.urgency = urgencyScore;
      score += urgencyScore;
      
      // ============================================
      // 5. COMPETITION LEVEL (40 points max)
      // ============================================
      const bidCount = bidCountMap[task.id] || 0;
      let competitionScore = 0;
      if (bidCount === 0) competitionScore = 40;
      else if (bidCount === 1) competitionScore = 30;
      else if (bidCount === 2) competitionScore = 20;
      else if (bidCount <= 5) competitionScore = 10;
      else competitionScore = 0;
      
      breakdown.competition = competitionScore;
      score += competitionScore;
      
      // ============================================
      // 6. TASK QUALITY (30 points max)
      // ============================================
      let qualityScore = 0;
      // Has description
      if (task.description && task.description.length > 50) qualityScore += 10;
      else if (task.description && task.description.length > 20) qualityScore += 5;
      // Has clear title
      if (task.title && task.title.length > 10) qualityScore += 5;
      // Has location specified (for non-remote)
      if (!isRemote && task.location) qualityScore += 5;
      // Has category
      if (task.category_slug || task.category) qualityScore += 5;
      // Has reasonable budget
      if (task.budget && task.budget > 0) qualityScore += 5;
      
      breakdown.quality = Math.min(30, qualityScore);
      score += Math.min(30, qualityScore);
      
      // ============================================
      // 7. BUDGET FIT (25 points max)
      // ============================================
      const budget = Number(task.budget);
      let budgetScore = 0;
      if (budget >= 1000) budgetScore = 25;
      else if (budget >= 500) budgetScore = 20;
      else if (budget >= 200) budgetScore = 15;
      else if (budget >= 100) budgetScore = 10;
      else if (budget > 0) budgetScore = 5;
      
      breakdown.budget = budgetScore;
      score += budgetScore;
      
      // ============================================
      // 8. TASKER PROFILE BONUS (20 points max)
      // ============================================
      let profileScore = 0;
      if (profile?.bio && profile.bio.length > 20) profileScore += 5;
      if (profile?.rating && profile.rating >= 4.5) profileScore += 8;
      else if (profile?.rating && profile.rating >= 4.0) profileScore += 5;
      if (profile?.total_reviews && profile.total_reviews >= 10) profileScore += 7;
      else if (profile?.total_reviews && profile.total_reviews >= 5) profileScore += 4;
      
      breakdown.profile = Math.min(20, profileScore);
      score += Math.min(20, profileScore);
      
      // ============================================
      // 9. RECENCY (15 points max)
      // ============================================
      const createdAt = new Date(task.created_at);
      const hoursOld = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);
      let recencyScore = 0;
      if (hoursOld <= 6) recencyScore = 15;
      else if (hoursOld <= 24) recencyScore = 12;
      else if (hoursOld <= 48) recencyScore = 8;
      else if (hoursOld <= 72) recencyScore = 5;
      else if (hoursOld <= 168) recencyScore = 2;
      
      breakdown.recency = recencyScore;
      score += recencyScore;
      
      // ============================================
      // 10. CLIENT TRUST SCORE (10 points max)
      // ============================================
      let clientScore = 0;
      const clientProfile = task.profiles as any;
      if (clientProfile) {
        if (clientProfile.kyc_status === 'verified') clientScore += 5;
        if (clientProfile.rating && clientProfile.rating >= 4.0) clientScore += 3;
        if (clientProfile.total_reviews && clientProfile.total_reviews >= 3) clientScore += 2;
      }
      
      breakdown.clientTrust = clientScore;
      score += clientScore;
      
      // ============================================
      // 11. INVITED TASK BONUS (10 points max)
      // ============================================
      let invitedScore = 0;
      if (task.preferred_tasker_id === user.id) {
        invitedScore = 10;
      }
      
      breakdown.invited = invitedScore;
      score += invitedScore;
      
      // Convert to percentage (450 -> 100)
      const percentageScore = Math.round((score / 450) * 100);
      scores[task.id] = percentageScore;
      scoreBreakdowns[task.id] = { raw: score, breakdown, tier: taskerTier };
    }

    console.log('✅ Calculated scores for', Object.keys(scores).length, 'tasks');
    console.log('📊 Sample breakdowns:', Object.entries(scoreBreakdowns).slice(0, 2));

    return new Response(JSON.stringify({ scores, breakdowns: scoreBreakdowns }), {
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

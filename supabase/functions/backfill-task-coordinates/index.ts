import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface GeocodingResult {
  lat: string;
  lon: string;
  display_name: string;
}

async function geocodeLocation(location: string): Promise<{ lat: number; lon: number } | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(location)}&limit=1`;
    
    const response = await fetch(url, {
      headers: {
        "User-Agent": "Taskigate/1.0",
      },
    });

    if (!response.ok) {
      console.error(`Geocoding failed for "${location}": ${response.status}`);
      return null;
    }

    const results: GeocodingResult[] = await response.json();
    
    if (results.length === 0) {
      console.log(`No geocoding results for "${location}"`);
      return null;
    }

    return {
      lat: parseFloat(results[0].lat),
      lon: parseFloat(results[0].lon),
    };
  } catch (error) {
    console.error(`Geocoding error for "${location}":`, error);
    return null;
  }
}

// Rate limit helper - Nominatim requires 1 request per second
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get tasks with location but no coordinates
    const { data: tasks, error: fetchError } = await supabase
      .from("tasks")
      .select("id, location")
      .not("location", "is", null)
      .is("latitude", null)
      .limit(100); // Process in batches

    if (fetchError) {
      console.error("Error fetching tasks:", fetchError);
      return new Response(
        JSON.stringify({ error: fetchError.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!tasks || tasks.length === 0) {
      return new Response(
        JSON.stringify({ message: "No tasks need geocoding", processed: 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Found ${tasks.length} tasks to geocode`);

    let processed = 0;
    let failed = 0;
    const results: { id: string; location: string; success: boolean }[] = [];

    for (const task of tasks) {
      if (!task.location) continue;

      // Rate limit: wait 1.1 seconds between requests (Nominatim policy)
      if (processed > 0) {
        await delay(1100);
      }

      const coords = await geocodeLocation(task.location);

      if (coords) {
        const { error: updateError } = await supabase
          .from("tasks")
          .update({ latitude: coords.lat, longitude: coords.lon })
          .eq("id", task.id);

        if (updateError) {
          console.error(`Failed to update task ${task.id}:`, updateError);
          failed++;
          results.push({ id: task.id, location: task.location, success: false });
        } else {
          processed++;
          results.push({ id: task.id, location: task.location, success: true });
          console.log(`Geocoded task ${task.id}: ${task.location} -> (${coords.lat}, ${coords.lon})`);
        }
      } else {
        failed++;
        results.push({ id: task.id, location: task.location, success: false });
      }
    }

    return new Response(
      JSON.stringify({
        message: `Geocoding complete`,
        total: tasks.length,
        processed,
        failed,
        results,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Backfill error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

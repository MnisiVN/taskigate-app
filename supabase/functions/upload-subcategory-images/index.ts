import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Generate consistent prompt for brand colors - plain style without circles
function generatePrompt(subcategoryName: string, categoryName: string): string {
  return `Professional flat vector illustration of ${subcategoryName.toLowerCase()} service.
Style: Clean, modern, minimalist illustration. NOT an icon. NO circular frames, NO circular backgrounds, NO badge shapes, NO containers around the subject.
Colors: Primary dark teal (#147474), with light teal/mint (#A8D5D5) accents. NO other colors allowed.
Background: Pure solid white (#FFFFFF). No gradients, no patterns, no shapes in the background.
Composition: The main subject should fill the frame naturally without any decorative borders, circles, or shapes surrounding it. Direct illustration of the service concept.
Context: ${categoryName.toLowerCase()} service category.
Important: Do NOT place the illustration inside any circular or rounded frame. The subject should stand alone on white.`;
}

// Generate image using Lovable AI Gateway
async function generateImage(prompt: string, apiKey: string): Promise<string | null> {
  try {
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-image-preview",
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
        modalities: ["image", "text"],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI Gateway error:", response.status, errorText);
      return null;
    }

    const data = await response.json();
    const imageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
    
    if (!imageUrl) {
      console.error("No image URL in response:", JSON.stringify(data));
      return null;
    }

    return imageUrl;
  } catch (error) {
    console.error("Error generating image:", error);
    return null;
  }
}

// Convert base64 data URL to Uint8Array
function base64ToUint8Array(base64DataUrl: string): Uint8Array {
  const base64 = base64DataUrl.split(",")[1];
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !LOVABLE_API_KEY) {
      throw new Error("Missing required environment variables");
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Parse query params for filtering
    const url = new URL(req.url);
    const categoryId = url.searchParams.get("category_id");
    const offset = parseInt(url.searchParams.get("offset") || "0");
    const limit = parseInt(url.searchParams.get("limit") || "20");
    const slugFilter = url.searchParams.get("slug"); // For regenerating a single image

    // Build query for subcategories with their parent category
    let query = supabase
      .from("service_subcategories")
      .select(`
        id,
        slug,
        name,
        image_url,
        category_id,
        service_categories!inner (
          name
        )
      `)
      .eq("is_active", true)
      .order("id");

    if (categoryId) {
      query = query.eq("category_id", parseInt(categoryId));
    }

    if (slugFilter) {
      query = query.eq("slug", slugFilter);
    } else {
      query = query.range(offset, offset + limit - 1);
    }

    const { data: subcategories, error: fetchError } = await query;

    if (fetchError) {
      throw new Error(`Failed to fetch subcategories: ${fetchError.message}`);
    }

    if (!subcategories || subcategories.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: "No subcategories to process", processed: 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const results: Array<{ slug: string; status: string; url?: string; error?: string }> = [];
    let successCount = 0;
    let errorCount = 0;

    for (const subcategory of subcategories) {
      const categoryName = (subcategory.service_categories as any)?.name || "General";
      
      console.log(`Processing: ${subcategory.name} (${subcategory.slug})`);

      // Generate the prompt
      const prompt = generatePrompt(subcategory.name, categoryName);
      
      // Generate the image
      const imageDataUrl = await generateImage(prompt, LOVABLE_API_KEY);

      if (!imageDataUrl) {
        results.push({ slug: subcategory.slug, status: "error", error: "Failed to generate image" });
        errorCount++;
        continue;
      }

      try {
        // Convert base64 to bytes
        const imageBytes = base64ToUint8Array(imageDataUrl);
        const fileName = `subcategory-${subcategory.slug}.png`;

        // Upload to Supabase Storage
        const { error: uploadError } = await supabase.storage
          .from("category-images")
          .upload(fileName, imageBytes, {
            contentType: "image/png",
            upsert: true,
          });

        if (uploadError) {
          throw new Error(`Upload failed: ${uploadError.message}`);
        }

        // Get public URL
        const { data: urlData } = supabase.storage
          .from("category-images")
          .getPublicUrl(fileName);

        const publicUrl = urlData.publicUrl;

        // Update the subcategory record
        const { error: updateError } = await supabase
          .from("service_subcategories")
          .update({ image_url: publicUrl })
          .eq("id", subcategory.id);

        if (updateError) {
          throw new Error(`Database update failed: ${updateError.message}`);
        }

        results.push({ slug: subcategory.slug, status: "success", url: publicUrl });
        successCount++;
        console.log(`Success: ${subcategory.slug} -> ${publicUrl}`);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        results.push({ slug: subcategory.slug, status: "error", error: errorMessage });
        errorCount++;
        console.error(`Error processing ${subcategory.slug}:`, errorMessage);
      }

      // Rate limit: wait 1 second between generations
      if (subcategories.indexOf(subcategory) < subcategories.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        processed: results.length,
        summary: { success: successCount, errors: errorCount },
        results,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Function error:", error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : "Unknown error" 
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

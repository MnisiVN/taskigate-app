import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Category slug to image file mapping
const categoryImageMap: Record<string, string> = {
  'handyman-home': 'handyman-home.png',
  'plumbing-water': 'plumbing-water.png',
  'electrical-lighting': 'electrical-lighting.png',
  'solar-backup-power': 'solar-backup-power.png',
  'gas-appliances': 'gas-appliances.png',
  'security-fencing-access': 'security-fencing.png',
  'painting-roofing-waterproofing': 'painting-roofing.png',
  'carpentry-joinery-cabinetry': 'carpentry-joinery.png',
  'tiling-flooring-paving': 'tiling-flooring.png',
  'gardening-landscaping-outdoor': 'gardening-outdoor.png',
  'cleaning-housekeeping': 'cleaning-housekeeping.png',
  'moving-removal-delivery': 'moving-delivery.png',
  'auto-mobile-services': 'auto-services.png',
  'it-devices-smart-home': 'tech-devices.png',
  'business-admin-bookkeeping': 'business-admin.png',
  'web-design-marketing': 'web-design.png',
  'events-hospitality': 'events-hospitality.png',
  'lessons-coaching': 'lessons-coaching.png',
  'specialist-repairs-maintenance': 'repairs-specialist.png',
  'compliance-certificates': 'compliance-certificates.png',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get all categories
    const { data: categories, error: catError } = await supabase
      .from('service_categories')
      .select('id, slug, name');

    if (catError) {
      throw new Error(`Failed to fetch categories: ${catError.message}`);
    }

    console.log(`Found ${categories?.length} categories to process`);

    const results: { slug: string; status: string; url?: string; error?: string }[] = [];
    const bucketName = 'category-images';

    for (const category of categories || []) {
      const imageFile = categoryImageMap[category.slug];
      
      if (!imageFile) {
        results.push({
          slug: category.slug,
          status: 'skipped',
          error: 'No image mapping found'
        });
        continue;
      }

      // Construct the public URL for the image
      const imageUrl = `${supabaseUrl}/storage/v1/object/public/${bucketName}/${imageFile}`;

      // Update the category with the image URL
      const { error: updateError } = await supabase
        .from('service_categories')
        .update({ image_url: imageUrl })
        .eq('id', category.id);

      if (updateError) {
        results.push({
          slug: category.slug,
          status: 'error',
          error: updateError.message
        });
      } else {
        results.push({
          slug: category.slug,
          status: 'success',
          url: imageUrl
        });
      }
    }

    // Also set default image URL
    const defaultImageUrl = `${supabaseUrl}/storage/v1/object/public/${bucketName}/default-category.png`;

    console.log('Processing complete:', JSON.stringify(results, null, 2));

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Category image URLs updated',
        results,
        defaultImageUrl
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

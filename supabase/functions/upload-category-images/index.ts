import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Category configurations with prompts for image generation
const categoryConfigs: { slug: string; prompt: string; fileName: string }[] = [
  { slug: 'handyman-home', prompt: 'Flat cartoon illustration of home maintenance tools including hammer, wrench, and toolbox, South African inspired warm colors, minimal clean design, white background', fileName: 'handyman-home.png' },
  { slug: 'plumbing-water', prompt: 'Flat cartoon illustration of plumbing with water pipes, tap, and water drops, blue and teal colors, minimal clean design, white background', fileName: 'plumbing-water.png' },
  { slug: 'electrical-lighting', prompt: 'Flat cartoon illustration of electrical work with light bulb, wires, and plug, yellow and orange accent colors, minimal clean design, white background', fileName: 'electrical-lighting.png' },
  { slug: 'solar-backup-power', prompt: 'Flat cartoon illustration of solar panels with sun rays and battery, green and yellow colors, minimal clean design, white background', fileName: 'solar-backup-power.png' },
  { slug: 'gas-appliances', prompt: 'Flat cartoon illustration of gas stove with blue flame, appliance icons, warm colors, minimal clean design, white background', fileName: 'gas-appliances.png' },
  { slug: 'security-fencing-access', prompt: 'Flat cartoon illustration of security with padlock, CCTV camera, and fence, blue and gray colors, minimal clean design, white background', fileName: 'security-fencing.png' },
  { slug: 'painting-roofing-waterproofing', prompt: 'Flat cartoon illustration of painting with paint roller, bucket, and roof tiles, colorful palette, minimal clean design, white background', fileName: 'painting-roofing.png' },
  { slug: 'carpentry-joinery-cabinetry', prompt: 'Flat cartoon illustration of carpentry with wood planks, saw, and cabinet, brown and orange colors, minimal clean design, white background', fileName: 'carpentry-joinery.png' },
  { slug: 'tiling-flooring-paving', prompt: 'Flat cartoon illustration of tiling with floor tiles pattern and trowel, terracotta and gray colors, minimal clean design, white background', fileName: 'tiling-flooring.png' },
  { slug: 'gardening-landscaping-outdoor', prompt: 'Flat cartoon illustration of gardening with plants, lawn mower, and tree, green colors, minimal clean design, white background', fileName: 'gardening-outdoor.png' },
  { slug: 'cleaning-housekeeping', prompt: 'Flat cartoon illustration of cleaning with mop, broom, and sparkles, blue and white colors, minimal clean design, white background', fileName: 'cleaning-housekeeping.png' },
  { slug: 'moving-removal-delivery', prompt: 'Flat cartoon illustration of moving truck with cardboard boxes, orange and brown colors, minimal clean design, white background', fileName: 'moving-delivery.png' },
  { slug: 'auto-mobile-services', prompt: 'Flat cartoon illustration of car service with vehicle, tire, and wrench, red and gray colors, minimal clean design, white background', fileName: 'auto-services.png' },
  { slug: 'it-devices-smart-home', prompt: 'Flat cartoon illustration of technology with computer, smartphone, and wifi symbol, blue and purple colors, minimal clean design, white background', fileName: 'tech-devices.png' },
  { slug: 'business-admin-bookkeeping', prompt: 'Flat cartoon illustration of business with calculator, documents, and briefcase, navy and gold colors, minimal clean design, white background', fileName: 'business-admin.png' },
  { slug: 'web-design-marketing', prompt: 'Flat cartoon illustration of web design with browser window and color palette, purple and pink colors, minimal clean design, white background', fileName: 'web-design.png' },
  { slug: 'events-hospitality', prompt: 'Flat cartoon illustration of events with party decorations, catering tray, and camera, festive colors, minimal clean design, white background', fileName: 'events-hospitality.png' },
  { slug: 'lessons-coaching', prompt: 'Flat cartoon illustration of education with books, graduation cap, and music notes, blue and green colors, minimal clean design, white background', fileName: 'lessons-coaching.png' },
  { slug: 'specialist-repairs-maintenance', prompt: 'Flat cartoon illustration of specialist repairs with gears, precision tools, and machinery, metallic gray and orange colors, minimal clean design, white background', fileName: 'repairs-specialist.png' },
  { slug: 'compliance-certificates', prompt: 'Flat cartoon illustration of compliance with certificate document, checkmark, and official stamp, green and gold colors, minimal clean design, white background', fileName: 'compliance-certificates.png' },
  { slug: 'beauty-grooming', prompt: 'Flat cartoon illustration of beauty and grooming with scissors, comb, and makeup brush, pink and purple colors, minimal clean design, white background', fileName: 'beauty-grooming.png' },
];

async function generateImage(prompt: string, apiKey: string): Promise<Uint8Array | null> {
  try {
    console.log(`🎨 Generating image for: ${prompt.substring(0, 50)}...`);
    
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
            content: prompt
          }
        ],
        modalities: ["image", "text"]
      })
    });

    if (!response.ok) {
      console.error(`Image generation failed: ${response.status}`);
      return null;
    }

    const data = await response.json();
    const imageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
    
    if (!imageUrl || !imageUrl.startsWith('data:image')) {
      console.error('No valid image URL in response');
      return null;
    }

    // Extract base64 data and convert to Uint8Array
    const base64Data = imageUrl.split(',')[1];
    const binaryString = atob(base64Data);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    console.log(`✅ Image generated successfully (${bytes.length} bytes)`);
    return bytes;
  } catch (error) {
    console.error('Error generating image:', error);
    return null;
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
    
    if (!lovableApiKey) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const bucketName = 'category-images';

    // Get all categories from database
    const { data: categories, error: catError } = await supabase
      .from('service_categories')
      .select('id, slug, name');

    if (catError) {
      throw new Error(`Failed to fetch categories: ${catError.message}`);
    }

    console.log(`📋 Found ${categories?.length} categories in database`);

    const results: { slug: string; status: string; url?: string; error?: string }[] = [];

    // Process each category
    for (const category of categories || []) {
      const config = categoryConfigs.find(c => c.slug === category.slug);
      
      if (!config) {
        console.log(`⚠️ No config found for: ${category.slug}`);
        results.push({
          slug: category.slug,
          status: 'skipped',
          error: 'No image config found'
        });
        continue;
      }

      try {
        // Generate the image
        const imageBytes = await generateImage(config.prompt, lovableApiKey);
        
        if (!imageBytes) {
          results.push({
            slug: category.slug,
            status: 'error',
            error: 'Image generation failed'
          });
          continue;
        }

        // Upload to storage
        const { error: uploadError } = await supabase.storage
          .from(bucketName)
          .upload(config.fileName, imageBytes, {
            contentType: 'image/png',
            upsert: true
          });

        if (uploadError) {
          console.error(`Upload error for ${category.slug}:`, uploadError);
          results.push({
            slug: category.slug,
            status: 'error',
            error: `Upload failed: ${uploadError.message}`
          });
          continue;
        }

        // Get public URL
        const { data: urlData } = supabase.storage
          .from(bucketName)
          .getPublicUrl(config.fileName);

        const imageUrl = urlData.publicUrl;

        // Update database
        const { error: updateError } = await supabase
          .from('service_categories')
          .update({ image_url: imageUrl })
          .eq('id', category.id);

        if (updateError) {
          results.push({
            slug: category.slug,
            status: 'error',
            error: `DB update failed: ${updateError.message}`
          });
        } else {
          console.log(`✅ ${category.slug} -> ${imageUrl}`);
          results.push({
            slug: category.slug,
            status: 'success',
            url: imageUrl
          });
        }

        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));

      } catch (error) {
        console.error(`Error processing ${category.slug}:`, error);
        results.push({
          slug: category.slug,
          status: 'error',
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    // Generate and upload default image
    console.log('🎨 Generating default category image...');
    const defaultImageBytes = await generateImage(
      'Flat cartoon illustration of a generic service icon with tools and helping hands, neutral warm colors, minimal clean design, white background',
      lovableApiKey
    );

    if (defaultImageBytes) {
      await supabase.storage
        .from(bucketName)
        .upload('default-category.png', defaultImageBytes, {
          contentType: 'image/png',
          upsert: true
        });
      
      const { data: defaultUrlData } = supabase.storage
        .from(bucketName)
        .getPublicUrl('default-category.png');
      
      console.log(`✅ Default image uploaded: ${defaultUrlData.publicUrl}`);
    }

    const successCount = results.filter(r => r.status === 'success').length;
    const errorCount = results.filter(r => r.status === 'error').length;

    console.log(`\n📊 Summary: ${successCount} success, ${errorCount} errors, ${results.length - successCount - errorCount} skipped`);

    return new Response(
      JSON.stringify({
        success: true,
        message: `Processed ${results.length} categories`,
        summary: { success: successCount, errors: errorCount },
        results
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('❌ Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

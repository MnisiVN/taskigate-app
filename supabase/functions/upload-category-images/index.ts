import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Generate consistent prompt for subcategory images - centered, no text
function generateSubcategoryPrompt(subcategoryName: string, categoryName: string): string {
  return `Professional flat vector illustration of ${subcategoryName.toLowerCase()} service.
Style: Clean, modern, minimalist illustration. NOT an icon. NO circular frames, NO badges, NO containers.
Colors: Primary dark teal (#147474), with light teal/mint (#A8D5D5) accents only.
Background: Pure solid white (#FFFFFF). No gradients, no patterns.
Composition: Subject perfectly centered in the frame. Balanced, symmetrical placement.
CRITICAL: Absolutely NO text, NO words, NO letters, NO labels, NO captions, NO numbers anywhere in the image. Pure illustration only.
Context: ${categoryName.toLowerCase()} category.
Do NOT add any circular frames or decorative borders. Subject only, centered on white.`;
}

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
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI Gateway error:", response.status, errorText);
      return null;
    }

    const data = await response.json();
    const imageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
    
    if (!imageUrl || !imageUrl.startsWith('data:image')) {
      console.error("No valid image data in response");
      return null;
    }

    // Convert base64 to Uint8Array
    const base64 = imageUrl.split(",")[1];
    const binaryString = atob(base64);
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

    // Check for subcategory mode via query param
    const url = new URL(req.url);
    const mode = url.searchParams.get('mode') || 'categories';
    const offset = parseInt(url.searchParams.get('offset') || '0');
    const limit = parseInt(url.searchParams.get('limit') || '10');

    if (mode === 'subcategories') {
      // Handle subcategory image generation
      console.log(`📋 Processing subcategories (offset: ${offset}, limit: ${limit})`);

      const { data: subcategories, error: subError } = await supabase
        .from('service_subcategories')
        .select(`
          id,
          slug,
          name,
          category_id,
          service_categories!inner (
            name
          )
        `)
        .eq('is_active', true)
        .order('id')
        .range(offset, offset + limit - 1);

      if (subError) {
        throw new Error(`Failed to fetch subcategories: ${subError.message}`);
      }

      if (!subcategories || subcategories.length === 0) {
        return new Response(
          JSON.stringify({ success: true, message: 'No subcategories to process', processed: 0 }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      console.log(`Found ${subcategories.length} subcategories to process`);

      const results: { slug: string; status: string; url?: string; error?: string }[] = [];

      for (const sub of subcategories) {
        const categoryName = (sub.service_categories as any)?.name || 'General';
        console.log(`Processing: ${sub.name} (${sub.slug})`);

        try {
          const prompt = generateSubcategoryPrompt(sub.name, categoryName);
          const imageBytes = await generateImage(prompt, lovableApiKey);

          if (!imageBytes) {
            results.push({ slug: sub.slug, status: 'error', error: 'Image generation failed' });
            continue;
          }

          const fileName = `subcategory-${sub.slug}.png`;

          const { error: uploadError } = await supabase.storage
            .from(bucketName)
            .upload(fileName, imageBytes, {
              contentType: 'image/png',
              upsert: true
            });

          if (uploadError) {
            results.push({ slug: sub.slug, status: 'error', error: `Upload failed: ${uploadError.message}` });
            continue;
          }

          const { data: urlData } = supabase.storage
            .from(bucketName)
            .getPublicUrl(fileName);

          const { error: updateError } = await supabase
            .from('service_subcategories')
            .update({ image_url: urlData.publicUrl })
            .eq('id', sub.id);

          if (updateError) {
            results.push({ slug: sub.slug, status: 'error', error: `DB update failed: ${updateError.message}` });
          } else {
            console.log(`✅ ${sub.slug} -> ${urlData.publicUrl}`);
            results.push({ slug: sub.slug, status: 'success', url: urlData.publicUrl });
          }

          // Rate limit delay
          await new Promise(resolve => setTimeout(resolve, 1000));
        } catch (error) {
          results.push({ slug: sub.slug, status: 'error', error: error instanceof Error ? error.message : 'Unknown error' });
        }
      }

      const successCount = results.filter(r => r.status === 'success').length;
      const errorCount = results.filter(r => r.status === 'error').length;

      return new Response(
        JSON.stringify({
          success: true,
          mode: 'subcategories',
          processed: results.length,
          summary: { success: successCount, errors: errorCount },
          results
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Default: process categories
    const { data: categories, error: catError } = await supabase
      .from('service_categories')
      .select('id, slug, name');

    if (catError) {
      throw new Error(`Failed to fetch categories: ${catError.message}`);
    }

    console.log(`📋 Found ${categories?.length} categories in database`);

    const results: { slug: string; status: string; url?: string; error?: string }[] = [];

    for (const category of categories || []) {
      const config = categoryConfigs.find(c => c.slug === category.slug);
      
      if (!config) {
        console.log(`⚠️ No config found for: ${category.slug}`);
        results.push({ slug: category.slug, status: 'skipped', error: 'No image config found' });
        continue;
      }

      try {
        const imageBytes = await generateImage(config.prompt, lovableApiKey);
        
        if (!imageBytes) {
          results.push({ slug: category.slug, status: 'error', error: 'Image generation failed' });
          continue;
        }

        const { error: uploadError } = await supabase.storage
          .from(bucketName)
          .upload(config.fileName, imageBytes, {
            contentType: 'image/png',
            upsert: true
          });

        if (uploadError) {
          results.push({ slug: category.slug, status: 'error', error: `Upload failed: ${uploadError.message}` });
          continue;
        }

        const { data: urlData } = supabase.storage
          .from(bucketName)
          .getPublicUrl(config.fileName);

        const { error: updateError } = await supabase
          .from('service_categories')
          .update({ image_url: urlData.publicUrl })
          .eq('id', category.id);

        if (updateError) {
          results.push({ slug: category.slug, status: 'error', error: `DB update failed: ${updateError.message}` });
        } else {
          console.log(`✅ ${category.slug} -> ${urlData.publicUrl}`);
          results.push({ slug: category.slug, status: 'success', url: urlData.publicUrl });
        }

        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error) {
        results.push({ slug: category.slug, status: 'error', error: error instanceof Error ? error.message : 'Unknown error' });
      }
    }

    // Generate default image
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
    }

    const successCount = results.filter(r => r.status === 'success').length;
    const errorCount = results.filter(r => r.status === 'error').length;

    return new Response(
      JSON.stringify({
        success: true,
        mode: 'categories',
        message: `Processed ${results.length} categories`,
        summary: { success: successCount, errors: errorCount },
        results
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('❌ Error:', error);
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

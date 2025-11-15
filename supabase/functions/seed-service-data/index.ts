import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import categoriesData from './taskable_rsa_category_facet_tree_compliance_rules_v_0.json' with { type: 'json' };
import priceData from './taskable_za_price_guide_v_0.json' with { type: 'json' };

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    );

    // Check if user is admin
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing authorization' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser(token);
    
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Check if user is admin using the has_role security definer function
    const { data: hasAdminRole, error: roleError } = await supabaseClient
      .rpc('has_role', { _user_id: user.id, _role: 'admin' });

    if (roleError || !hasAdminRole) {
      return new Response(JSON.stringify({ error: 'Admin access required' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const results = {
      categories: 0,
      subcategories: 0,
      priceHints: 0,
      errors: [] as string[]
    };

    // Seed categories and subcategories
    for (const category of categoriesData.categories) {
      const { error: catError } = await supabaseClient
        .from('service_categories')
        .upsert({
          id: category.id,
          slug: category.slug,
          name: category.name,
          icon: category.icon,
          sort_order: category.id,
          is_active: true
        }, { onConflict: 'id' });

      if (catError) {
        results.errors.push(`Category ${category.slug}: ${catError.message}`);
        continue;
      }
      results.categories++;

      // Seed subcategories
      for (const subcat of category.subcategories) {
        const subcatData: any = subcat;
        const { error: subcatError } = await supabaseClient
          .from('service_subcategories')
          .upsert({
            id: subcatData.id,
            category_id: category.id,
            slug: subcatData.slug,
            name: subcatData.name,
            description: subcatData.description || null,
            regulated: subcatData.regulated || false,
            ruleset_ref: subcatData.rulesetRef || null,
            search_tags: subcatData.search_tags || [],
            scoping_questions: subcatData.scoping_questions || [],
            is_active: true
          }, { onConflict: 'id' });

        if (subcatError) {
          results.errors.push(`Subcategory ${subcat.slug}: ${subcatError.message}`);
          continue;
        }
        results.subcategories++;
      }
    }

    // Seed price hints
    for (const [slug, hints] of Object.entries(priceData.price_hints)) {
      const hintsData: any = hints;
      const priceHint: any = {
        subcategory_slug: slug,
        currency: hintsData.unit || 'ZAR',
        basis: hintsData.basis,
        labour_only: hintsData.labour_only !== undefined ? hintsData.labour_only : true
      };

      if (hintsData.hourly) {
        priceHint.hourly_min = hintsData.hourly[0];
        priceHint.hourly_max = hintsData.hourly[1];
      }
      if (hintsData.fixed) {
        priceHint.fixed_min = hintsData.fixed[0];
        priceHint.fixed_max = hintsData.fixed[1];
      }
      if (hintsData.callout) {
        priceHint.callout_min = hintsData.callout[0];
        priceHint.callout_max = hintsData.callout[1];
      }
      if (hintsData.per_meter) {
        priceHint.per_unit_min = hintsData.per_meter[0];
        priceHint.per_unit_max = hintsData.per_meter[1];
        priceHint.unit_type = 'meter';
      }
      if (hintsData.per_m2) {
        priceHint.per_unit_min = hintsData.per_m2[0];
        priceHint.per_unit_max = hintsData.per_m2[1];
        priceHint.unit_type = 'm2';
      }
      if (hintsData.per_km) {
        priceHint.per_unit_min = hintsData.per_km[0];
        priceHint.per_unit_max = hintsData.per_km[1];
        priceHint.unit_type = 'km';
      }

      // Delete existing price hint for this subcategory
      await supabaseClient
        .from('service_price_hints')
        .delete()
        .eq('subcategory_slug', slug);

      const { error: priceError } = await supabaseClient
        .from('service_price_hints')
        .insert(priceHint);

      if (priceError) {
        results.errors.push(`Price hint ${slug}: ${priceError.message}`);
        continue;
      }
      results.priceHints++;
    }

    return new Response(JSON.stringify({
      success: true,
      message: 'Service data seeded successfully',
      results
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Error:', error);
    return new Response(JSON.stringify({
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

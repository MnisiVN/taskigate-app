import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const { userId, title, body, data, icon, badge, tag } = await req.json();

    console.log(`Sending push notification to user: ${userId}`);
    console.log(`Title: ${title}, Body: ${body}`);

    // Get user's push subscriptions
    const { data: subscriptions, error: subError } = await supabase
      .from('push_subscriptions')
      .select('*')
      .eq('user_id', userId);

    if (subError) {
      console.error('Error fetching subscriptions:', subError);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch subscriptions' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!subscriptions || subscriptions.length === 0) {
      console.log('No push subscriptions found for user');
      return new Response(
        JSON.stringify({ success: false, message: 'No subscriptions found' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const payload = {
      title,
      body,
      icon: icon || '/pwa-192x192.png',
      badge: badge || '/favicon-32x32.png',
      tag: tag || 'default',
      data: data || {},
      timestamp: Date.now(),
    };

    let successCount = 0;
    const failedEndpoints: string[] = [];

    // Send to each subscription endpoint
    for (const sub of subscriptions) {
      try {
        // Simple POST to the push endpoint
        // Note: In production, you'd want to use proper web-push encryption
        const response = await fetch(sub.endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'TTL': '86400',
          },
          body: JSON.stringify(payload),
        });

        if (response.ok || response.status === 201) {
          successCount++;
          console.log(`Push sent successfully to endpoint: ${sub.endpoint.substring(0, 50)}...`);
        } else {
          console.error(`Push failed for endpoint: ${response.status} ${response.statusText}`);
          if (response.status === 404 || response.status === 410) {
            // Subscription is expired or invalid
            failedEndpoints.push(sub.endpoint);
          }
        }
      } catch (error) {
        console.error('Error sending to endpoint:', error);
        failedEndpoints.push(sub.endpoint);
      }
    }

    // Remove failed/expired subscriptions
    if (failedEndpoints.length > 0) {
      console.log(`Removing ${failedEndpoints.length} failed subscriptions`);
      await supabase
        .from('push_subscriptions')
        .delete()
        .in('endpoint', failedEndpoints);
    }

    console.log(`Push notifications sent: ${successCount}/${subscriptions.length} successful`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        sent: successCount, 
        failed: failedEndpoints.length 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in send-push-notification:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

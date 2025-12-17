import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

/**
 * This edge function is triggered by a database webhook when a new notification is inserted.
 * It automatically sends a push notification to the user's subscribed devices.
 */
serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    // Parse the webhook payload
    const webhookPayload = await req.json();
    console.log('[Trigger Push] Received webhook:', JSON.stringify(webhookPayload));

    // Handle different webhook payload formats
    const notification = webhookPayload.record || webhookPayload;
    
    if (!notification || !notification.user_id) {
      console.log('[Trigger Push] No valid notification data in payload');
      return new Response(
        JSON.stringify({ success: false, message: 'No notification data' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[Trigger Push] Processing notification for user: ${notification.user_id}`);
    console.log(`[Trigger Push] Type: ${notification.type}, Title: ${notification.title}`);

    // Call the send-push-notification function
    const pushPayload = {
      userId: notification.user_id,
      title: notification.title,
      body: notification.message,
      type: notification.type,
      taskId: notification.task_id,
      bidId: notification.bid_id,
      data: notification.metadata || {},
    };

    // Use fetch to call the send-push-notification function
    const pushResponse = await fetch(`${supabaseUrl}/functions/v1/send-push-notification`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabaseServiceKey}`,
      },
      body: JSON.stringify(pushPayload),
    });

    const pushResult = await pushResponse.json();
    console.log('[Trigger Push] Push notification result:', pushResult);

    return new Response(
      JSON.stringify({ 
        success: true, 
        notification_id: notification.id,
        push_result: pushResult 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[Trigger Push] Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

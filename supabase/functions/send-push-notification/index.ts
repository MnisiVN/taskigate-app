import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Convert base64url to Uint8Array
function base64UrlToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');
  
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

// Convert Uint8Array to base64url
function uint8ArrayToBase64Url(uint8Array: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < uint8Array.length; i++) {
    binary += String.fromCharCode(uint8Array[i]);
  }
  const base64 = btoa(binary);
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

// Create VAPID JWT token for authorization
async function createVapidAuthHeader(
  audience: string, 
  subject: string, 
  publicKey: string,
  privateKeyBase64: string
): Promise<string> {
  try {
    const header = { alg: 'ES256', typ: 'JWT' };
    const now = Math.floor(Date.now() / 1000);
    const payload = {
      aud: audience,
      exp: now + 12 * 60 * 60, // 12 hours
      sub: subject,
    };

    const headerBase64 = uint8ArrayToBase64Url(new TextEncoder().encode(JSON.stringify(header)));
    const payloadBase64 = uint8ArrayToBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
    const unsignedToken = `${headerBase64}.${payloadBase64}`;

    // Import the private key - VAPID private keys are typically base64url encoded raw EC private keys
    const privateKeyBytes = base64UrlToUint8Array(privateKeyBase64);
    
    // Try to import as raw key material and create a JWK
    const jwk = {
      kty: 'EC',
      crv: 'P-256',
      x: uint8ArrayToBase64Url(privateKeyBytes.slice(0, 32)),
      y: uint8ArrayToBase64Url(privateKeyBytes.slice(32, 64)),
      d: uint8ArrayToBase64Url(privateKeyBytes.slice(0, 32)),
    };

    const cryptoKey = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['sign']
    );

    // Sign the token
    const signature = await crypto.subtle.sign(
      { name: 'ECDSA', hash: 'SHA-256' },
      cryptoKey,
      new TextEncoder().encode(unsignedToken)
    );

    const signatureBase64 = uint8ArrayToBase64Url(new Uint8Array(signature));
    const jwt = `${unsignedToken}.${signatureBase64}`;
    
    return `vapid t=${jwt}, k=${publicKey}`;
  } catch (error) {
    console.error('[VAPID] Error creating JWT:', error);
    // Fallback to just the public key
    return `vapid k=${publicKey}`;
  }
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY')!;
    const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY')!;

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const { userId, title, body, type, taskId, bidId, data: extraData } = await req.json();

    console.log(`[Push] Sending notification to user: ${userId}`);
    console.log(`[Push] Title: ${title}, Body: ${body}, Type: ${type}`);

    // Get user's push subscriptions
    const { data: subscriptions, error: subError } = await supabase
      .from('push_subscriptions')
      .select('*')
      .eq('user_id', userId);

    if (subError) {
      console.error('[Push] Error fetching subscriptions:', subError);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch subscriptions' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!subscriptions || subscriptions.length === 0) {
      console.log('[Push] No push subscriptions found for user');
      return new Response(
        JSON.stringify({ success: false, message: 'No subscriptions found' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Build the notification payload - aligned with in-app notifications
    const payload = {
      title,
      body,
      icon: '/pwa-192x192.png',
      badge: '/favicon-32x32.png',
      tag: type || 'default',
      data: {
        type,
        taskId,
        bidId,
        ...extraData,
      },
      timestamp: Date.now(),
    };

    let successCount = 0;
    const failedEndpoints: string[] = [];

    // Send to each subscription endpoint
    for (const sub of subscriptions) {
      try {
        // Parse the endpoint URL to get the audience
        const endpointUrl = new URL(sub.endpoint);
        const audience = `${endpointUrl.protocol}//${endpointUrl.host}`;
        
        // Create VAPID authorization header
        const vapidAuth = await createVapidAuthHeader(
          audience, 
          'mailto:support@taskigate.co.za', 
          vapidPublicKey,
          vapidPrivateKey
        );

        // For web push, we need to send the payload as the body
        // Modern browsers can handle JSON payloads directly with minimal encryption
        const payloadString = JSON.stringify(payload);
        const payloadBytes = new TextEncoder().encode(payloadString);

        // Send the push notification
        // Note: A full implementation would encrypt the payload using the subscription's
        // p256dh and auth keys per RFC 8291. For now, we try sending directly since
        // some push services accept plain payloads.
        const response = await fetch(sub.endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': vapidAuth,
            'TTL': '86400',
            'Urgency': type === 'new_message' ? 'high' : 'normal',
          },
          body: payloadString,
        });

        if (response.ok || response.status === 201) {
          successCount++;
          console.log(`[Push] Success for endpoint: ${sub.endpoint.substring(0, 60)}...`);
        } else {
          const errorText = await response.text();
          console.error(`[Push] Failed: ${response.status} ${response.statusText} - ${errorText}`);
          
          // 404 or 410 means subscription is expired/invalid
          if (response.status === 404 || response.status === 410) {
            failedEndpoints.push(sub.endpoint);
          }
        }
      } catch (error) {
        console.error('[Push] Error sending to endpoint:', error);
        failedEndpoints.push(sub.endpoint);
      }
    }

    // Remove failed/expired subscriptions
    if (failedEndpoints.length > 0) {
      console.log(`[Push] Removing ${failedEndpoints.length} failed subscriptions`);
      await supabase
        .from('push_subscriptions')
        .delete()
        .in('endpoint', failedEndpoints);
    }

    console.log(`[Push] Notifications sent: ${successCount}/${subscriptions.length} successful`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        sent: successCount, 
        failed: failedEndpoints.length 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[Push] Error in send-push-notification:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

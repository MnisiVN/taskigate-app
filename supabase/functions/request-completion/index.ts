import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Input validation schema - using passthrough to allow extra fields like 'content'
const requestCompletionSchema = z.object({
  taskId: z.string().uuid('Invalid task ID format'),
  evidence: z.array(z.object({
    url: z.string().url('Invalid URL format').optional(),
    type: z.string().max(50, 'Type must be less than 50 characters').optional(),
    description: z.string().max(500, 'Description must be less than 500 characters').optional(),
    content: z.string().max(500, 'Content must be less than 500 characters').optional(),
  }).passthrough()).max(20, 'Maximum 20 evidence items allowed').optional().default([]),
});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    // Service client to perform privileged updates after auth checks
    const serviceClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const {
      data: { user },
      error: userError,
    } = await supabaseClient.auth.getUser();

    if (userError || !user) {
      console.error('Authentication error:', userError);
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse and validate input
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ error: 'Invalid JSON body' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const parseResult = requestCompletionSchema.safeParse(rawBody);
    if (!parseResult.success) {
      const errorMessages = parseResult.error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ');
      console.error('Validation error:', errorMessages);
      return new Response(
        JSON.stringify({ error: `Validation failed: ${errorMessages}` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { taskId, evidence } = parseResult.data;

    console.log(`Processing completion request for task ${taskId} by user ${user.id}`);

    // Get task details
    const { data: task, error: taskError } = await supabaseClient
      .from('tasks')
      .select('*')
      .eq('id', taskId)
      .single();

    if (taskError || !task) {
      console.error('Error fetching task:', taskError);
      return new Response(
        JSON.stringify({ error: 'Task not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get accepted bid details
    const { data: acceptedBid, error: bidError } = await supabaseClient
      .from('bids')
      .select('*')
      .eq('id', task.accepted_bid_id)
      .single();

    if (bidError || !acceptedBid) {
      console.error('Error fetching accepted bid:', bidError);
      return new Response(
        JSON.stringify({ error: 'Accepted bid not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify user is the assigned tasker
    if (acceptedBid.tasker_id !== user.id) {
      return new Response(
        JSON.stringify({ error: 'Only the assigned tasker can request completion' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify task is in progress or amendment approved
    if (task.status !== 'in_progress' && task.status !== 'amendment_approved') {
      return new Response(
        JSON.stringify({ error: 'Task must be in progress or amendment approved to request completion' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Update task status to awaiting_review with completion evidence
    const reviewDeadline = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    
    const { error: updateError } = await serviceClient
      .from('tasks')
      .update({ 
        status: 'awaiting_review',
        completion_evidence: evidence,
        completion_requested_at: new Date().toISOString(),
        review_deadline: reviewDeadline.toISOString(),
        updated_at: new Date().toISOString() 
      })
      .eq('id', taskId);

    if (updateError) {
      console.error('Error updating task status:', updateError);
      throw updateError;
    }

    console.log(`Task ${taskId} status updated to awaiting_review (awaiting client review)`);

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Completion requested. Awaiting client review.',
        data: { taskId },
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in request-completion function:', error);
    const errorMessage = error instanceof Error ? error.message : 'Internal server error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

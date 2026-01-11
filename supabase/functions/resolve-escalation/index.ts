import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';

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
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    // Verify user authentication
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      console.error('Authentication failed:', authError);
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if user is admin
    const { data: userRole } = await supabaseClient
      .rpc('get_user_role', { user_uuid: user.id });

    if (userRole !== 'admin') {
      return new Response(
        JSON.stringify({ error: 'Admin access required' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { 
      amendmentId, 
      decision, 
      decisionType, // 'discount' | 'rework' | 'accept_as_is' | 'extend_inspection'
      discountAmount,
      daysToDeliver,
      daysToInspect,
      notes 
    } = await req.json();

    console.log('Resolving escalation:', { amendmentId, decision, decisionType, discountAmount, daysToDeliver, daysToInspect });

    // Use service role for updates
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Fetch the amendment with issue_type
    const { data: amendment, error: amendmentError } = await supabaseAdmin
      .from('amendments')
      .select('*, tasks(*)')
      .eq('id', amendmentId)
      .single();

    if (amendmentError || !amendment) {
      console.error('Amendment not found:', amendmentError);
      return new Response(
        JSON.stringify({ error: 'Amendment not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const task = amendment.tasks;
    const taskId = amendment.task_id;

    // Fetch escrow details for TradeSafe integration
    const { data: escrow, error: escrowError } = await supabaseAdmin
      .from('escrows')
      .select('*')
      .eq('ref_id', taskId)
      .eq('ref_type', 'task')
      .single();

    if (escrowError || !escrow || !escrow.provider_ref) {
      console.error('Escrow not found:', escrowError);
      return new Response(
        JSON.stringify({ error: 'Escrow details not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Update the amendment with marketplace decision and verify the update
    const amendmentUpdatePayload = {
      status: 'resolved',
      marketplace_decision: decision,
      marketplace_decided_at: new Date().toISOString(),
      marketplace_decided_by: user.id,
      // Update with actual resolution values
      proposed_refund: decisionType === 'discount' ? discountAmount : amendment.proposed_refund,
      proposed_days_to_deliver: decisionType === 'rework' ? daysToDeliver : amendment.proposed_days_to_deliver,
      proposed_days_to_inspect: daysToInspect || amendment.proposed_days_to_inspect,
    };
    
    console.log('Updating amendment with payload:', amendmentUpdatePayload);
    
    const { data: updatedAmendment, error: updateError } = await supabaseAdmin
      .from('amendments')
      .update(amendmentUpdatePayload)
      .eq('id', amendmentId)
      .select('id, status, marketplace_decided_at, marketplace_decision')
      .single();

    if (updateError) {
      console.error('Failed to update amendment:', updateError);
      return new Response(
        JSON.stringify({ error: 'Failed to update amendment' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    // Verify the update was successful
    if (!updatedAmendment || updatedAmendment.status !== 'resolved' || !updatedAmendment.marketplace_decided_at) {
      console.error('Amendment update verification failed:', {
        expected: { status: 'resolved', marketplace_decided_at: 'not null' },
        actual: updatedAmendment
      });
      return new Response(
        JSON.stringify({ error: 'Amendment update verification failed - status not updated correctly' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    console.log('Amendment updated successfully:', {
      id: updatedAmendment.id,
      status: updatedAmendment.status,
      marketplace_decided_at: updatedAmendment.marketplace_decided_at
    });

    // ======================== TradeSafe Integration ========================
    let tradeSafeResult: { success: boolean; error?: string | null } = { success: false, error: null };

    try {
      console.log('Starting TradeSafe sync for escalation resolution...');
      
      // Get TradeSafe access token
      const accessToken = await getTradeSafeAccessToken();
      
      // Get transaction allocation ID
      const allocationId = await getTransactionAllocationId(accessToken, escrow.provider_ref);
      console.log('Got allocation ID:', allocationId);

      if (decisionType === 'accept_as_is') {
        // Issue Denied - Cancel the pending TradeSafe amendment
        // Original allocation value remains unchanged, client can now approve
        console.log('Decision: accept_as_is - cancelling TradeSafe amendment');
        tradeSafeResult = await cancelTradeSafeAmendment(
          accessToken, 
          allocationId, 
          decision || 'Escalation resolved: work accepted as-is by marketplace'
        );
        
      } else if (decisionType === 'discount') {
        // Admin applying a discount
        // 1. Cancel existing amendment (if any)
        // 2. Create new amendment with admin-decided value
        // 3. Accept it immediately (admin acts as arbiter)
        console.log('Decision: discount - creating new TradeSafe amendment with discounted value');
        
        const discount = Number(discountAmount) || 0;
        const newValue = Math.max(0, Number(escrow.amount) - discount);
        console.log(`Discount: ${discount}, Original: ${escrow.amount}, New value: ${newValue}`);
        
        // Try to cancel existing amendment first (may fail if already cancelled, that's OK)
        try {
          await cancelTradeSafeAmendment(accessToken, allocationId, 'Replacing with admin marketplace decision');
          console.log('Existing amendment cancelled');
        } catch (cancelError) {
          console.log('No existing amendment to cancel or already cancelled:', cancelError);
        }
        
        // Create new amendment with the admin-decided discounted value
        const createResult = await createTradeSafeAmendment(
          accessToken, 
          allocationId, 
          newValue, 
          `Marketplace resolution: ${decision || 'Discount applied by admin'}`
        );
        
        if (createResult.success) {
          console.log('New TradeSafe amendment created:', createResult.amendmentId);
          
          // Store the TradeSafe amendment ID in the database for traceability
          if (createResult.amendmentId) {
            const { error: tsIdUpdateError } = await supabaseAdmin
              .from('amendments')
              .update({ tradesafe_amendment_id: createResult.amendmentId })
              .eq('id', amendmentId);
            
            if (tsIdUpdateError) {
              console.error('Failed to store TradeSafe amendment ID:', tsIdUpdateError);
            } else {
              console.log('TradeSafe amendment ID stored:', createResult.amendmentId);
            }
          }
          
          // Accept the new amendment immediately (admin is the arbiter)
          tradeSafeResult = await acceptTradeSafeAmendment(accessToken, allocationId);
        } else {
          tradeSafeResult = { success: false, error: createResult.error };
        }
        
        // IMPORTANT: Always update local escrow amount regardless of TradeSafe sync result
        // The admin's decision is the source of truth - local state should reflect it
        const { error: escrowUpdateError } = await supabaseAdmin
          .from('escrows')
          .update({ amount: newValue })
          .eq('id', escrow.id);
        
        if (escrowUpdateError) {
          console.error('Failed to update escrow amount:', escrowUpdateError);
        } else {
          console.log(`Escrow amount updated from ${escrow.amount} to ${newValue} (discount applied)`);
        }
        
      } else if (decisionType === 'rework') {
        // Admin orders rework - create and accept a new TradeSafe amendment
        // (original was cancelled when tasker declined, triggering escalation)
        console.log('Decision: rework - creating new TradeSafe amendment with original value');
        
        const createResult = await createTradeSafeAmendment(
          accessToken,
          allocationId,
          escrow.amount, // Same value - no financial change
          `Admin resolution: Rework ordered - ${decision || 'Tasker must redo work'}`
        );
        
        if (createResult.success) {
          // Store the TradeSafe amendment ID in the database for traceability
          if (createResult.amendmentId) {
            const { error: tsIdUpdateError } = await supabaseAdmin
              .from('amendments')
              .update({ tradesafe_amendment_id: createResult.amendmentId })
              .eq('id', amendmentId);
            
            if (tsIdUpdateError) {
              console.error('Failed to store TradeSafe amendment ID:', tsIdUpdateError);
            } else {
              console.log('TradeSafe amendment ID stored:', createResult.amendmentId);
            }
          }
          
          tradeSafeResult = await acceptTradeSafeAmendment(accessToken, allocationId);
        } else {
          tradeSafeResult = { success: false, error: createResult.error };
        }
        
      } else if (decisionType === 'extend_inspection') {
        // Admin grants more review time - create and accept a new TradeSafe amendment
        // (original was cancelled when tasker declined, triggering escalation)
        console.log('Decision: extend_inspection - creating new TradeSafe amendment with original value');
        
        const createResult = await createTradeSafeAmendment(
          accessToken,
          allocationId,
          escrow.amount, // Same value - no financial change
          `Admin resolution: Inspection extended - ${decision || 'Client given more review time'}`
        );
        
        if (createResult.success) {
          // Store the TradeSafe amendment ID in the database for traceability
          if (createResult.amendmentId) {
            const { error: tsIdUpdateError } = await supabaseAdmin
              .from('amendments')
              .update({ tradesafe_amendment_id: createResult.amendmentId })
              .eq('id', amendmentId);
            
            if (tsIdUpdateError) {
              console.error('Failed to store TradeSafe amendment ID:', tsIdUpdateError);
            } else {
              console.log('TradeSafe amendment ID stored:', createResult.amendmentId);
            }
          }
          
          tradeSafeResult = await acceptTradeSafeAmendment(accessToken, allocationId);
        } else {
          tradeSafeResult = { success: false, error: createResult.error };
        }
      }
      
      console.log('TradeSafe sync result:', tradeSafeResult);
      
    } catch (tradeSafeError) {
      const errorMsg = tradeSafeError instanceof Error ? tradeSafeError.message : String(tradeSafeError);
      console.error('TradeSafe sync error:', errorMsg);
      tradeSafeResult = { success: false, error: errorMsg };
      // Don't fail the whole request - local updates already applied
    }

    // ======================== Task Status Update ========================
    // Determine next task status based on decision type
    let newTaskStatus: string;
    const taskUpdateFields: Record<string, unknown> = {};

    if (decisionType === 'accept_as_is') {
      // Issue denied - client should now approve (work is acceptable)
      newTaskStatus = 'awaiting_review';
    } else if (decisionType === 'rework') {
      // Tasker needs to redo work - go back to in_progress
      newTaskStatus = 'in_progress';
    } else if (decisionType === 'discount') {
      // With discount applied, client should approve
      newTaskStatus = 'awaiting_review';
    } else if (decisionType === 'extend_inspection') {
      // Extended review time - stay in awaiting_review but update deadline
      newTaskStatus = 'awaiting_review';
      const extensionDays = Number(daysToInspect) || 3;
      const newDeadline = new Date();
      newDeadline.setDate(newDeadline.getDate() + extensionDays);
      taskUpdateFields.review_deadline = newDeadline.toISOString();
      console.log(`Extended review deadline by ${extensionDays} days to ${newDeadline.toISOString()}`);
    } else {
      // Fallback
      newTaskStatus = 'awaiting_review';
    }

    taskUpdateFields.status = newTaskStatus;

    // Update task status
    const { error: taskUpdateError } = await supabaseAdmin
      .from('tasks')
      .update(taskUpdateFields)
      .eq('id', taskId);

    if (taskUpdateError) {
      console.error('Failed to update task status:', taskUpdateError);
    } else {
      console.log(`Task status updated to ${newTaskStatus}`);
    }

    // ======================== Notifications ========================
    // Get parties for notifications
    const { data: bid } = await supabaseAdmin
      .from('bids')
      .select('tasker_id')
      .eq('id', task.accepted_bid_id)
      .single();

    // Create notifications
    const notifications = [];

    let decisionMessage: string;
    switch (decisionType) {
      case 'accept_as_is':
        decisionMessage = 'The work has been deemed acceptable. Please approve to complete the task.';
        break;
      case 'rework':
        decisionMessage = 'The tasker has been asked to rework the deliverables.';
        break;
      case 'discount':
        decisionMessage = `A discount of R${(Number(discountAmount) || 0).toFixed(2)} has been applied. Please approve to complete the task.`;
        break;
      case 'extend_inspection':
        const days = Number(daysToInspect) || 3;
        decisionMessage = `You have been granted ${days} additional day(s) to review the work.`;
        break;
      default:
        decisionMessage = 'The escalation has been resolved.';
    }

    // Notify client
    notifications.push({
      user_id: task.client_id,
      type: 'task_status_changed',
      title: 'Escalation Resolved',
      message: `Decision for "${task.title}": ${decisionMessage}`,
      task_id: taskId,
      metadata: { resolved: true, decisionType },
    });

    // Notify tasker
    if (bid?.tasker_id) {
      notifications.push({
        user_id: bid.tasker_id,
        type: 'task_status_changed',
        title: 'Escalation Resolved',
        message: `Decision for "${task.title}": ${decisionMessage}`,
        task_id: taskId,
        metadata: { resolved: true, decisionType },
      });
    }

    // Insert notifications
    if (notifications.length > 0) {
      await supabaseAdmin.from('notifications').insert(notifications);
    }

    console.log('Escalation resolved successfully');

    return new Response(
      JSON.stringify({
        success: true,
        amendmentId,
        newTaskStatus,
        tradeSafe: tradeSafeResult,
        message: 'Escalation resolved',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error resolving escalation:', error);
    const errorMessage = error instanceof Error ? error.message : 'Internal server error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

/* ------------------------------- Utilities ------------------------------- */

function envIsProduction() {
  return (Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production') === 'production';
}

function tradesafeGraphqlUrl() {
  return envIsProduction() 
    ? 'https://api.tradesafe.co.za/graphql' 
    : 'https://api-developer.tradesafe.dev/graphql';
}

async function graphqlFetch<T>(
  accessToken: string,
  query: string,
  variables?: Record<string, unknown>
): Promise<{ data?: T; errors?: Array<{ message: string }> }> {
  const resp = await fetch(tradesafeGraphqlUrl(), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`
    },
    body: JSON.stringify({ query, variables })
  });

  if (!resp.ok) {
    const text = await resp.text();
    console.error('GraphQL HTTP error:', resp.status, text);
    throw new Error(`GraphQL HTTP ${resp.status}`);
  }

  return resp.json();
}

/* --------------------------- TradeSafe Integrations --------------------------- */

async function getTradeSafeAccessToken(): Promise<string> {
  const clientId = Deno.env.get('TRADESAFE_CLIENT_ID');
  const clientSecret = Deno.env.get('TRADESAFE_CLIENT_SECRET');
  const authUrl = 'https://auth.tradesafe.co.za/oauth/token';

  const response = await fetch(authUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
      scope: '*'
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('TradeSafe auth failed:', {
      status: response.status,
      statusText: response.statusText,
      body: errorText,
      clientId: clientId ? 'SET' : 'MISSING',
      clientSecret: clientSecret ? 'SET' : 'MISSING'
    });
    throw new Error(`Failed to get TradeSafe access token: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  return data.access_token as string;
}

/**
 * Fetch the TradeSafe transaction and return the first allocation ID.
 */
async function getTransactionAllocationId(accessToken: string, transactionId: string): Promise<string> {
  const query = `
    query GetTransaction($id: ID!) {
      transaction(id: $id) {
        id
        allocations { id }
      }
    }
  `;

  const { data, errors } = await graphqlFetch<{
    transaction?: { allocations?: Array<{ id: string }> | null } | null;
  }>(accessToken, query, { id: transactionId });

  if (errors?.length) {
    console.error('GraphQL errors (GetTransaction):', errors);
    throw new Error(errors[0].message || 'Failed to fetch transaction allocation');
  }

  const allocations = data?.transaction?.allocations;
  if (!allocations || allocations.length === 0) {
    throw new Error('No allocations found for transaction');
  }

  return allocations[0].id;
}

/**
 * Get the current amendment ID for a given allocation.
 */
async function getCurrentAmendmentId(accessToken: string, allocationId: string): Promise<string> {
  const query = `
    query GetCurrentAmendment($allocationId: ID!) {
      allocation(id: $allocationId) {
        id
        currentAmendment { id state accepted }
      }
    }
  `;

  const { data, errors } = await graphqlFetch<{
    allocation?: { currentAmendment?: { id: string | null } | null } | null;
  }>(accessToken, query, { allocationId });

  if (errors?.length) {
    console.error('GraphQL errors (GetCurrentAmendment):', errors);
    throw new Error(errors[0].message || 'Failed to fetch current amendment');
  }

  const amendmentId = data?.allocation?.currentAmendment?.id;
  if (!amendmentId) {
    throw new Error('No current amendment found for allocation');
  }

  return amendmentId;
}

/**
 * Accept an amendment in TradeSafe.
 */
async function acceptTradeSafeAmendment(
  accessToken: string, 
  allocationId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const amendmentId = await getCurrentAmendmentId(accessToken, allocationId);

    const mutation = `
      mutation AmendmentAccept($id: ID!) {
        amendmentAccept(id: $id) {
          id
          state
        }
      }
    `;

    const { data, errors } = await graphqlFetch<{
      amendmentAccept?: { id?: string | null } | null;
    }>(accessToken, mutation, { id: amendmentId });

    if (errors?.length) {
      console.error('TradeSafe amendmentAccept GraphQL errors:', errors);
      return { success: false, error: errors[0].message || 'Unknown error' };
    }

    const resultId = data?.amendmentAccept?.id;
    return { success: !!resultId };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { success: false, error: msg };
  }
}

/**
 * Cancel an amendment in TradeSafe.
 */
async function cancelTradeSafeAmendment(
  accessToken: string, 
  allocationId: string, 
  comment: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const amendmentId = await getCurrentAmendmentId(accessToken, allocationId);

    const mutation = `
      mutation AmendmentCancel($id: ID!, $comment: String!) {
        amendmentCancel(id: $id, comment: $comment) {
          id
          state
        }
      }
    `;

    const { data, errors } = await graphqlFetch<{
      amendmentCancel?: { id?: string | null } | null;
    }>(accessToken, mutation, { id: amendmentId, comment: comment || 'Amendment cancelled by marketplace' });

    if (errors?.length) {
      console.error('TradeSafe amendmentCancel GraphQL errors:', errors);
      return { success: false, error: errors[0].message || 'Unknown error' };
    }

    const resultId = data?.amendmentCancel?.id;
    return { success: !!resultId };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { success: false, error: msg };
  }
}

/**
 * Create a new amendment in TradeSafe with a specific value.
 */
async function createTradeSafeAmendment(
  accessToken: string, 
  allocationId: string,
  newValue: number,
  comment?: string
): Promise<{ success: boolean; error?: string; amendmentId?: string }> {
  const mutation = `
    mutation AmendmentCreate($allocationId: ID!, $input: AmendmentInput!) {
      amendmentCreate(allocationId: $allocationId, input: $input) {
        id
        state
      }
    }
  `;

  const input: Record<string, unknown> = {
    value: newValue
  };
  if (comment) {
    input.comment = comment;
  }

  console.log('Creating TradeSafe amendment:', { allocationId, input });

  const { data, errors } = await graphqlFetch<{
    amendmentCreate?: { id?: string | null; state?: string } | null;
  }>(accessToken, mutation, { allocationId, input });

  if (errors?.length) {
    console.error('TradeSafe amendmentCreate GraphQL errors:', errors);
    return { success: false, error: errors[0].message || 'Unknown error' };
  }

  const result = data?.amendmentCreate;
  return { 
    success: !!result?.id, 
    amendmentId: result?.id ?? undefined,
    error: result ? undefined : 'No amendment ID returned'
  };
}

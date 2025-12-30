import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
};

// Counter-offer schema
const counterOfferSchema = z.object({
  type: z.enum(['discount', 'rework', 'extend_inspection']),
  proposedRefund: z.number().optional(),
  proposedDaysToDeliver: z.number().optional(),
  proposedDaysToInspect: z.number().optional(),
  message: z.string().optional(),
});

// Input validation schema
const respondToAmendmentSchema = z.object({
  amendmentId: z.string().uuid('Invalid amendment ID format'),
  accepted: z.boolean(),
  response: z.string()
    .max(2000, 'Response must be less than 2000 characters')
    .optional(),
  counterOffer: counterOfferSchema.optional(),
});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Create client for auth verification
    const supabaseAuth = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: {
            Authorization: req.headers.get('Authorization')!
          }
        }
      }
    );

    // Create admin client for system operations (bypasses RLS)
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Verify user authentication
    const {
      data: { user },
      error: authError
    } = await supabaseAuth.auth.getUser();

    if (authError || !user) {
      console.error('Authentication failed:', authError);
      return json({ error: 'Unauthorized' }, 401);
    }

    // Parse and validate input
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return json({ error: 'Invalid JSON body' }, 400);
    }

    const parseResult = respondToAmendmentSchema.safeParse(rawBody);
    if (!parseResult.success) {
      const errorMessages = parseResult.error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ');
      console.error('Validation error:', errorMessages);
      return json({ error: `Validation failed: ${errorMessages}` }, 400);
    }

    const { amendmentId, accepted, response, counterOffer } = parseResult.data;
    console.log('Responding to amendment:', { amendmentId, accepted, hasCounterOffer: !!counterOffer });

    // Fetch amendment details (joined with task)
    const { data: amendment, error: amendmentError } = await supabaseAuth
      .from('amendments')
      .select('*, tasks!inner(*)')
      .eq('id', amendmentId)
      .single();

    if (amendmentError || !amendment) {
      console.error('Amendment not found:', amendmentError);
      return json({ error: 'Amendment not found' }, 404);
    }

    // Verify amendment is pending
    if (amendment.status !== 'pending') {
      console.error('Amendment is not pending:', amendment.status);
      return json({ error: 'Amendment has already been responded to' }, 400);
    }

    // Fetch task and verify user is the assigned tasker via accepted bid
    const task = amendment.tasks;
    const { data: acceptedBid } = await supabaseAuth
      .from('bids')
      .select('tasker_id')
      .eq('id', task.accepted_bid_id)
      .single();

    if (!acceptedBid || acceptedBid.tasker_id !== user.id) {
      console.error('User is not assigned tasker');
      return json({ error: 'Not authorized to respond to this amendment' }, 403);
    }

    // Fetch escrow details
    const { data: escrow, error: escrowError } = await supabaseAuth
      .from('escrows')
      .select('*')
      .eq('ref_id', task.id)
      .eq('ref_type', 'task')
      .single();

    if (escrowError || !escrow || !escrow.provider_ref) {
      console.error('Escrow not found:', escrowError);
      return json({ error: 'Escrow details not found' }, 404);
    }

    // Get TradeSafe access token
    const accessToken = await getTradeSafeAccessToken();

    // Get transaction allocation ID from TradeSafe (by our escrow.provider_ref)
    const allocationId = await getTransactionAllocationId(accessToken, escrow.provider_ref);

    if (accepted) {
      // If tasker accepts, call TradeSafe to accept the amendment (BY AMENDMENT ID, not allocation)
      console.log('Tasker accepted amendment, calling TradeSafe amendmentAccept (by amendment id)');
      const acceptResult = await acceptTradeSafeAmendment(accessToken, allocationId);

      if (!acceptResult.success) {
        console.error('Failed to accept amendment on TradeSafe:', acceptResult.error);
        return json({ error: `Failed to accept amendment on TradeSafe: ${acceptResult.error ?? 'Unknown error'}` }, 500);
      }

      // Update amendment status to amendment_approved (use admin to bypass RLS)
      const { data: updatedAmendment, error: updateError } = await supabaseAdmin
        .from('amendments')
        .update({
          status: 'amendment_approved',
          tasker_response: response,
          responded_at: new Date().toISOString()
        })
        .eq('id', amendmentId)
        .select()
        .single();

      if (updateError) {
        console.error('Failed to update amendment:', updateError);
        return json({ error: 'Failed to update amendment record' }, 500);
      }

      // Determine the correct next task status based on issue_type
      const issueType = amendment.issue_type;
      let nextTaskStatus: string;
      const taskUpdateFields: Record<string, unknown> = {};
      let notificationTitle = 'Issue Accepted';
      let notificationMessage = `The tasker has accepted your issue for "${task.title}".`;

      switch (issueType) {
        case 'rework':
          // Tasker goes back to work on the task
          nextTaskStatus = 'in_progress';
          notificationTitle = 'Rework Accepted';
          notificationMessage = `The tasker has accepted to redo the work for "${task.title}". They will start working on the required changes.`;
          break;
        case 'discount':
          // Stay in awaiting_review, just the price changed
          nextTaskStatus = 'awaiting_review';
          notificationTitle = 'Discount Accepted';
          const discountAmount = amendment.proposed_refund || 0;
          notificationMessage = `The tasker has accepted a discount of R${discountAmount.toFixed(2)} for "${task.title}". You can now approve the task.`;
          // Update escrow amount to reflect the discount
          if (discountAmount > 0) {
            const newEscrowAmount = Math.max(0, escrow.amount - discountAmount);
            await supabaseAdmin.from('escrows')
              .update({ amount: newEscrowAmount })
              .eq('id', escrow.id);
            console.log(`Updated escrow amount from ${escrow.amount} to ${newEscrowAmount}`);
          }
          break;
        case 'extend_inspection':
          // Stay in awaiting_review, but extend the review_deadline
          nextTaskStatus = 'awaiting_review';
          const extensionDays = amendment.proposed_days_to_inspect || 3;
          const newDeadline = new Date();
          newDeadline.setDate(newDeadline.getDate() + extensionDays);
          taskUpdateFields.review_deadline = newDeadline.toISOString();
          notificationTitle = 'Extended Review Time Accepted';
          notificationMessage = `The tasker has granted you ${extensionDays} more day(s) to review "${task.title}".`;
          console.log(`Extended review deadline by ${extensionDays} days to ${newDeadline.toISOString()}`);
          break;
        default:
          // Fallback for legacy amendments without issue_type
          nextTaskStatus = 'amendment_approved';
          console.log('No issue_type found, using fallback status: amendment_approved');
      }

      taskUpdateFields.status = nextTaskStatus;

      // Update task with correct status and any additional fields
      const { error: taskUpdateError } = await supabaseAdmin
        .from('tasks')
        .update(taskUpdateFields)
        .eq('id', task.id);

      if (taskUpdateError) {
        console.error('Failed to update task status:', taskUpdateError);
        return json({ error: 'Failed to update task status' }, 500);
      }

      console.log(`Task status updated to ${nextTaskStatus} for issue_type: ${issueType}`);

      // Create notification for client with issue-type-specific message
      await supabaseAdmin.from('notifications').insert({
        user_id: task.client_id,
        type: 'task_status_changed',
        title: notificationTitle,
        message: notificationMessage,
        task_id: task.id,
        metadata: { amendmentId, accepted: true, issueType }
      });

      console.log('Amendment accepted and applied:', updatedAmendment.id);
      return json({ success: true, amendment: updatedAmendment, nextStatus: nextTaskStatus });
    } else {
      // If tasker declines, check if there's a counter-offer
      console.log('Tasker declined amendment', counterOffer ? 'with counter-offer' : 'without counter-offer');
      
      // Cancel the original amendment in TradeSafe
      const cancelResult = await cancelTradeSafeAmendment(accessToken, allocationId, response || '');

      // Handle "already cancelled" as idempotent success
      if (!cancelResult.success) {
        const errorMsg = cancelResult.error || '';
        const isAlreadyCancelled = errorMsg.includes('This allocation is already been disputed') 
          || errorMsg.toLowerCase().includes('already cancelled')
          || errorMsg.toLowerCase().includes('already canceled');
        
        if (!isAlreadyCancelled) {
          console.error('Failed to cancel amendment on TradeSafe:', cancelResult.error);
          return json({ error: `Failed to cancel amendment on TradeSafe: ${cancelResult.error ?? 'Unknown error'}` }, 500);
        }
        console.log('Amendment already cancelled on TradeSafe, proceeding with local update');
      }

      // Update original amendment status to declined (use admin to bypass RLS)
      const { data: updatedAmendment, error: amendmentUpdateError } = await supabaseAdmin
        .from('amendments')
        .update({
          status: 'declined',
          tasker_response: response,
          responded_at: new Date().toISOString()
        })
        .eq('id', amendmentId)
        .select()
        .single();

      if (amendmentUpdateError) {
        console.error('Failed to update amendment:', amendmentUpdateError);
        return json({ error: 'Failed to update amendment record' }, 500);
      }

      let counterOfferAmendment = null;

      // If there's a counter-offer, create a new amendment as a counter-proposal
      if (counterOffer) {
        const counterOfferData = {
          task_id: task.id,
          requester_id: user.id, // Tasker is now the requester
          reason_category: 'counter_offer',
          reason_details: counterOffer.message || response || 'Counter-offer from tasker',
          issue_type: counterOffer.type,
          proposed_refund: counterOffer.type === 'discount' ? counterOffer.proposedRefund : null,
          proposed_days_to_deliver: counterOffer.type === 'rework' ? counterOffer.proposedDaysToDeliver : null,
          proposed_days_to_inspect: counterOffer.type === 'rework' || counterOffer.type === 'extend_inspection' 
            ? counterOffer.proposedDaysToInspect : null,
          parent_amendment_id: amendmentId, // Link to original amendment
          status: 'pending',
          deadline: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(), // 48 hours
        };

        const { data: newAmendment, error: counterOfferError } = await supabaseAdmin
          .from('amendments')
          .insert(counterOfferData)
          .select()
          .single();

        if (counterOfferError) {
          console.error('Failed to create counter-offer amendment:', counterOfferError);
          // Don't fail the whole request, just log it
        } else {
          counterOfferAmendment = newAmendment;
          console.log('Counter-offer amendment created:', newAmendment.id);
        }

        // Update task status to show counter-offer pending
        await supabaseAdmin
          .from('tasks')
          .update({ status: 'amendment_requested' })
          .eq('id', task.id);

        // Create notification for client about counter-offer
        await supabaseAdmin.from('notifications').insert({
          user_id: task.client_id,
          type: 'task_status_changed',
          title: 'Counter-Offer Received',
          message: `The tasker has made a counter-offer for "${task.title}". Please review and respond.`,
          task_id: task.id,
          metadata: { 
            amendmentId: counterOfferAmendment?.id, 
            originalAmendmentId: amendmentId,
            isCounterOffer: true,
            counterOfferType: counterOffer.type
          }
        });
      } else {
        // No counter-offer, just decline - update task status back to awaiting_review
        const { error: taskUpdateError } = await supabaseAdmin
          .from('tasks')
          .update({ status: 'awaiting_review' })
          .eq('id', task.id);

        if (taskUpdateError) {
          console.error('Failed to update task status:', taskUpdateError);
          return json({ error: 'Failed to update task status' }, 500);
        }

        // Create notification for client about decline
        await supabaseAdmin.from('notifications').insert({
          user_id: task.client_id,
          type: 'task_status_changed',
          title: 'Issue Declined',
          message: `The tasker has declined your issue for "${task.title}". You can revise your request or escalate to marketplace review.`,
          task_id: task.id,
          metadata: { amendmentId, accepted: false }
        });
      }

      console.log('Amendment declined:', updatedAmendment.id);
      return json({ 
        success: true, 
        amendment: updatedAmendment,
        counterOfferAmendment
      });
    }
  } catch (error) {
    console.error('Error responding to amendment:', error);
    const errorMessage = error instanceof Error ? error.message : 'Internal server error';
    return json({ error: errorMessage }, 500);
  }
});

/* ------------------------------- Utilities ------------------------------- */

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json'
    }
  });
}

function envIsProduction() {
  return (Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production') === 'production';
}

function tradesafeGraphqlUrl() {
  return envIsProduction() ? 'https://api.tradesafe.co.za/graphql' : 'https://api-developer.tradesafe.dev/graphql';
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

async function getTradeSafeAccessToken() {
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
      url: authUrl,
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
async function getTransactionAllocationId(accessToken: string, transactionId: string) {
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
 * We accept amendments **by amendment id**, not by allocation id.
 */
async function getCurrentAmendmentId(accessToken: string, allocationId: string) {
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
 * Accept an amendment in TradeSafe:
 * 1) Resolve current amendment ID for the allocation.
 * 2) Call amendmentAccept(id: <amendmentId>).
 */
async function acceptTradeSafeAmendment(accessToken: string, allocationId: string) {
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
 * Cancel an amendment in TradeSafe:
 * 1) Resolve current amendment ID for the allocation.
 * 2) Call amendmentCancel(id: <amendmentId>, comment).
 */
async function cancelTradeSafeAmendment(accessToken: string, allocationId: string, comment: string) {
  try {
    // First get the current amendment ID (same as acceptTradeSafeAmendment)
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
    }>(accessToken, mutation, { id: amendmentId, comment: comment || 'Amendment declined by tasker' });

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
 * Dispute delivery in TradeSafe. Keep the allocationId-first approach, with a fallback to id, since
 * schemas may vary between environments. If the server rejects allocationId, we retry with id.
 */
async function disputeDelivery(accessToken: string, allocationId: string) {
  const tryWith = async (useAllocationId: boolean) => {
    const mutation = useAllocationId
      ? `
        mutation DeliveryDispute($allocationId: ID!) {
          deliveryDispute(allocationId: $allocationId) {
            id
            state
          }
        }
      `
      : `
        mutation DeliveryDispute($id: ID!) {
          deliveryDispute(id: $id) {
            id
            state
          }
        }
      `;

    const variables = useAllocationId ? { allocationId } : { id: allocationId };

    const { data, errors } = await graphqlFetch<{
      deliveryDispute?: { id?: string | null } | null;
    }>(accessToken, mutation, variables);

    return { data, errors };
  };

  // First attempt with allocationId
  const first = await tryWith(true);
  if (first.errors?.length) {
    const errStr = JSON.stringify(first.errors);
    console.error('TradeSafe deliveryDispute GraphQL errors (allocationId):', errStr);

    // If allocationId is unknown, try with id
    if (errStr.toLowerCase().includes('unknown argument "allocationid"') || errStr.toLowerCase().includes('argument "id"')) {
      const second = await tryWith(false);
      if (second.errors?.length) {
        console.error('TradeSafe deliveryDispute GraphQL errors (id):', second.errors);
        return { success: false, error: second.errors[0].message || 'Unknown error' };
      }
      const okId = second.data?.deliveryDispute?.id;
      return { success: !!okId };
    }

    return { success: false, error: first.errors[0].message || 'Unknown error' };
  }

  const okId = first.data?.deliveryDispute?.id;
  return { success: !!okId };
}

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Input validation schema
const cancelTaskSchema = z.object({
  taskId: z.string().uuid('Invalid task ID format'),
  reason: z.string()
    .min(1, 'Reason is required')
    .max(2000, 'Reason must be less than 2000 characters')
    .optional(),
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

    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) {
      throw new Error('Not authenticated');
    }

    // Parse and validate input
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ success: false, error: 'Invalid JSON body' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const parseResult = cancelTaskSchema.safeParse(rawBody);
    if (!parseResult.success) {
      const errorMessages = parseResult.error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ');
      console.error('Validation error:', errorMessages);
      return new Response(
        JSON.stringify({ success: false, error: `Validation failed: ${errorMessages}` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { taskId, reason } = parseResult.data;
    console.log('Cancel task requested:', { taskId, reason, userId: user.id });

    // Get task and escrow details
    const { data: task, error: taskError } = await supabaseClient
      .from('tasks')
      .select('*, accepted_bid_id, status')
      .eq('id', taskId)
      .single();

    if (taskError) throw taskError;

    // Check permissions
    if (task.client_id !== user.id) {
      throw new Error('Only the task owner can cancel the task');
    }

    // Check if task can be cancelled
    if (task.status === 'in_progress' || task.status === 'awaiting_review' || 
        task.status === 'completed') {
      throw new Error('Tasks cannot be cancelled after work has started');
    }

    // Get escrow details
    const { data: escrow } = await supabaseClient
      .from('escrows')
      .select('*')
      .eq('ref_id', taskId)
      .eq('ref_type', 'task')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    // Use service role client for updates
    const serviceClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    if (!escrow || escrow.status === 'pending_deposit') {
      // No escrow or not funded yet - simple cancellation
      const { error: updateError } = await serviceClient
        .from('tasks')
        .update({ status: 'cancelled' })
        .eq('id', taskId);

      if (updateError) throw updateError;

      if (escrow && escrow.provider_ref) {
        // Check transaction state and delete or cancel accordingly
        const transactionState = await getTransactionState(supabaseClient, escrow.provider_ref);
        
        if (transactionState === 'CREATED') {
          // Delete transaction if still in CREATED state
          await deleteTransaction(supabaseClient, escrow.provider_ref);
        } else {
          // Cancel transaction if in any other state
          await cancelTransaction(supabaseClient, escrow.provider_ref, reason);
        }
        
        await serviceClient
          .from('escrows')
          .update({ status: 'cancelled' })
          .eq('id', escrow.id);
      }

      return new Response(
        JSON.stringify({ success: true, message: 'Task cancelled successfully' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } else if (escrow.status === 'escrow_funded') {
      // Funded - need to request refund from TradeSafe
      const { error: updateError } = await serviceClient
        .from('tasks')
        .update({ status: 'cancelled_pending_refund' })
        .eq('id', taskId);

      if (updateError) throw updateError;

      // Cancel transaction with refund
      const result = await cancelTransaction(supabaseClient, escrow.provider_ref, reason);

      if (!result.success) {
        throw new Error(result.error || 'Failed to cancel transaction');
      }

      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'Refund initiated. The task will be cancelled once the refund is processed.' 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    throw new Error('Invalid escrow status');

  } catch (error) {
    console.error('Error cancelling task:', error);
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : 'Unknown error' }),
      { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

async function getTransactionState(supabaseClient: any, transactionId: string): Promise<string | null> {
  try {
    const { data, error } = await supabaseClient.functions.invoke('tradesafe-query', {
      body: {
        query: `
          query GetTransaction($id: ID!) {
            transaction(id: $id) {
              id
              state
            }
          }
        `,
        variables: { id: transactionId }
      }
    });

    if (error) {
      console.error('Error getting transaction state:', error);
      return null;
    }

    return data?.transaction?.state || null;
  } catch (error) {
    console.error('Exception getting transaction state:', error);
    return null;
  }
}

async function deleteTransaction(supabaseClient: any, transactionId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { data, error } = await supabaseClient.functions.invoke('tradesafe-query', {
      body: {
        query: `
          mutation DeleteTransaction($id: ID!) {
            transactionDelete(id: $id) {
              id
              state
            }
          }
        `,
        variables: { id: transactionId }
      }
    });

    if (error) {
      console.error('TradeSafe delete error:', error);
      return { success: false, error: error.message || 'Failed to delete transaction' };
    }

    console.log('Transaction deleted successfully:', transactionId);
    return { success: true };
  } catch (error) {
    console.error('Exception deleting transaction:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
}

async function cancelTransaction(supabaseClient: any, transactionId: string, comment?: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { data, error } = await supabaseClient.functions.invoke('tradesafe-query', {
      body: {
        query: `
          mutation CancelTransaction($id: ID!, $comment: String) {
            transactionCancel(id: $id, comment: $comment) {
              id
              state
            }
          }
        `,
        variables: { 
          id: transactionId,
          comment: comment || 'Task cancelled by client'
        }
      }
    });

    if (error) {
      console.error('TradeSafe cancel error:', error);
      return { success: false, error: error.message || 'Failed to cancel transaction' };
    }

    console.log('Transaction cancelled/refunded successfully:', data);
    return { success: true };
  } catch (error) {
    console.error('Exception cancelling transaction:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
}

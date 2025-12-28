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

    const { taskId, reasonCategory, reasonDetails, proposedChanges, proposedRefund, attachments } = await req.json();

    console.log('Creating amendment for task:', taskId);

    // Fetch task details
    const { data: task, error: taskError } = await supabaseClient
      .from('tasks')
      .select('*, accepted_bid_id')
      .eq('id', taskId)
      .single();

    if (taskError || !task) {
      console.error('Task not found:', taskError);
      return new Response(
        JSON.stringify({ error: 'Task not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify user is task owner
    if (task.client_id !== user.id) {
      console.error('User is not task owner');
      return new Response(
        JSON.stringify({ error: 'Not authorized to request amendments for this task' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify task is in awaiting_review status
    if (task.status !== 'awaiting_review') {
      console.error('Task is not in awaiting_review status:', task.status);
      return new Response(
        JSON.stringify({ error: 'Task is not awaiting review' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch escrow details
    const { data: escrow, error: escrowError } = await supabaseClient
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

    // Get TradeSafe access token
    const accessToken = await getTradeSafeAccessToken();
    
    // Get transaction allocation ID and check if delivery has been initiated
    const { allocationId, allocationState } = await getTransactionAllocationId(accessToken, escrow.provider_ref);
    
    // Check if we can create an amendment based on allocation state
    // DELIVERED is a legacy state - these tasks should be cancelled
    if (allocationState === 'DELIVERED') {
      console.log('Allocation is in DELIVERED state (legacy) - cannot process amendment');
      return new Response(
        JSON.stringify({ error: 'This task has a legacy payment status and cannot be amended. Please cancel this task and create a new one.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    // Use service role for status updates
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );
    
    // If allocation is in INITIATED state, work hasn't started yet
    // Move task back to 'funded' status so tasker can properly start it
    if (allocationState === 'INITIATED') {
      console.log('Allocation is in INITIATED state - work not started. Moving task back to funded status.');
      
      // Update task status back to funded
      const { error: revertError } = await supabaseAdmin
        .from('tasks')
        .update({ 
          status: 'funded',
          completion_requested_at: null,
          completion_evidence: []
        })
        .eq('id', taskId);
      
      if (revertError) {
        console.error('Failed to revert task status:', revertError);
        return new Response(
          JSON.stringify({ error: 'Failed to update task status' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      // Update escrow status back to escrow_funded
      await supabaseAdmin
        .from('escrows')
        .update({ status: 'escrow_funded' })
        .eq('id', escrow.id);
      
      console.log('Task reverted to funded status - tasker needs to start the work first');
      
      return new Response(
        JSON.stringify({ 
          success: true, 
          reverted: true,
          message: 'The tasker has not started work yet. The task has been moved back so the tasker can properly start it. Please ask the tasker to click "Start Work" first.'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    // Only create TradeSafe amendment if the allocation is in IN_PROGRESS or COMPLETE state
    let tradeSafeAmendmentCreated = false;
    
    if (['IN_PROGRESS', 'COMPLETE'].includes(allocationState)) {
      // Calculate new value - if refund requested, subtract it; otherwise keep current amount
      const newValue = proposedRefund ? Number(escrow.amount) - Number(proposedRefund) : Number(escrow.amount);
      
      // Create amendment on TradeSafe (value must always be provided)
      const amendmentResult = await createTradeSafeAmendment(
        accessToken, 
        allocationId,
        newValue,
        `${reasonCategory}: ${reasonDetails}${proposedChanges ? '\nProposed changes: ' + proposedChanges : ''}`
      );
      
      if (!amendmentResult.success) {
        console.error('Failed to create amendment on TradeSafe:', amendmentResult.error);
        return new Response(
          JSON.stringify({ error: amendmentResult.error || 'Failed to create amendment on TradeSafe' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      tradeSafeAmendmentCreated = true;
      console.log('TradeSafe amendment created successfully');
    } else {
      console.log(`Allocation is in ${allocationState} state - unexpected state for amendment`);
      return new Response(
        JSON.stringify({ error: `Cannot create amendment: TradeSafe allocation is in ${allocationState} state` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Upload attachments to storage if provided (base64 images)
    let uploadedUrls: string[] = [];
    if (attachments && Array.isArray(attachments) && attachments.length > 0) {
      console.log(`Uploading ${attachments.length} attachment(s)...`);
      
      for (const base64Photo of attachments) {
        try {
          // Check if it's a base64 data URL
          if (!base64Photo.startsWith('data:')) {
            // Already a URL, keep it
            uploadedUrls.push(base64Photo);
            continue;
          }
          
          // Extract base64 data and content type
          const matches = base64Photo.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
          if (!matches || matches.length !== 3) {
            console.error('Invalid base64 format');
            continue;
          }
          
          const contentType = matches[1];
          const base64Data = matches[2];
          
          // Convert base64 to Uint8Array
          const binaryString = atob(base64Data);
          const bytes = new Uint8Array(binaryString.length);
          for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
          }
          
          // Generate filename
          const fileExt = contentType.split('/')[1] || 'jpg';
          const fileName = `amendments/${taskId}/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
          
          // Upload to storage
          const { data: uploadData, error: uploadError } = await supabaseClient.storage
            .from('task-attachments')
            .upload(fileName, bytes, {
              contentType,
              upsert: false
            });
          
          if (uploadError) {
            console.error('Failed to upload attachment:', uploadError);
            continue;
          }
          
          // Get public URL
          const { data: { publicUrl } } = supabaseClient.storage
            .from('task-attachments')
            .getPublicUrl(fileName);
          
          uploadedUrls.push(publicUrl);
          console.log('Uploaded attachment:', publicUrl);
        } catch (err) {
          console.error('Error processing attachment:', err);
        }
      }
    }

    // Create amendment record in database
    const { data: amendment, error: amendmentError } = await supabaseClient
      .from('amendments')
      .insert({
        task_id: taskId,
        requester_id: user.id,
        reason_category: reasonCategory,
        reason_details: reasonDetails,
        proposed_changes: proposedChanges,
        proposed_refund: proposedRefund,
        attachments: uploadedUrls,
        deadline: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(), // 48 hours
      })
      .select()
      .single();

    if (amendmentError) {
      console.error('Failed to create amendment:', amendmentError);
      return new Response(
        JSON.stringify({ error: 'Failed to create amendment record' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }


    // Update task status to amendment_requested
    const { error: statusUpdateError } = await supabaseAdmin
      .from('tasks')
      .update({ status: 'amendment_requested' })
      .eq('id', taskId);

    if (statusUpdateError) {
      console.error('Failed to update task status with service role:', statusUpdateError);
    } else {
      console.log('Task status updated to amendment_requested');
    }

    if (statusUpdateError) {
      console.error('Failed to update task status with service role:', statusUpdateError);
    } else {
      console.log('Task status updated to amendment_requested');
    }

    console.log('Amendment created successfully:', amendment.id);

    return new Response(
      JSON.stringify({ success: true, amendment }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error creating amendment:', error);
    const errorMessage = error instanceof Error ? error.message : 'Internal server error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function getTradeSafeAccessToken(): Promise<string> {
  const clientId = Deno.env.get('TRADESAFE_CLIENT_ID');
  const clientSecret = Deno.env.get('TRADESAFE_CLIENT_SECRET');
  const authUrl = 'https://auth.tradesafe.co.za/oauth/token';

  const response = await fetch(authUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    body: JSON.stringify({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
      scope: '*',
    }),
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
  return data.access_token;
}

async function getTransactionAllocationId(accessToken: string, transactionId: string): Promise<{ allocationId: string; allocationState: string }> {
  const isProduction = (Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production') === 'production';
  const graphqlUrl = isProduction
    ? 'https://api.tradesafe.co.za/graphql'
    : 'https://api-developer.tradesafe.dev/graphql';

  const query = `
    query GetTransaction($id: ID!) {
      transaction(id: $id) {
        id
        allocations {
          id
          state
        }
      }
    }
  `;

  const response = await fetch(graphqlUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      query,
      variables: { id: transactionId },
    }),
  });

  if (!response.ok) {
    throw new Error('Failed to fetch transaction details');
  }

  const data = await response.json();
  
  if (data.errors) {
    console.error('GraphQL errors:', data.errors);
    throw new Error('Failed to fetch transaction allocation');
  }

  const allocations = data.data?.transaction?.allocations;
  if (!allocations || allocations.length === 0) {
    throw new Error('No allocations found for transaction');
  }

  const allocation = allocations[0];
  console.log('Allocation state:', allocation.state);

  return { allocationId: allocation.id, allocationState: allocation.state };
}

async function contestDelivery(accessToken: string, allocationId: string, reason: string): Promise<{ success: boolean; error?: string }> {
  const isProduction = (Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production') === 'production';
  const graphqlUrl = isProduction
    ? 'https://api.tradesafe.co.za/graphql'
    : 'https://api-developer.tradesafe.dev/graphql';

  // Use allocationDeclineDelivery to reject the delivery and put allocation back in IN_PROGRESS
  const mutation = `
    mutation AllocationDeclineDelivery($id: ID!, $comment: String) {
      allocationDeclineDelivery(id: $id, comment: $comment) {
        id
        state
      }
    }
  `;

  console.log('Declining delivery for allocation:', allocationId);

  const response = await fetch(graphqlUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      query: mutation,
      variables: { id: allocationId, comment: reason },
    }),
  });

  if (!response.ok) {
    return { success: false, error: 'Failed to decline delivery' };
  }

  const data = await response.json();
  
  if (data.errors) {
    console.error('GraphQL errors declining delivery:', data.errors);
    return { success: false, error: data.errors[0]?.message || 'Unknown error' };
  }

  const result = data.data?.allocationDeclineDelivery;
  console.log('Decline delivery result:', result);
  return { success: !!result?.id };
}

async function initiateDelivery(accessToken: string, allocationId: string): Promise<{ success: boolean; error?: string }> {
  const isProduction = (Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production') === 'production';
  const graphqlUrl = isProduction
    ? 'https://api.tradesafe.co.za/graphql'
    : 'https://api-developer.tradesafe.dev/graphql';

  const mutation = `
    mutation AllocationStartDelivery($id: ID!) {
      allocationStartDelivery(id: $id) {
        id
        state
      }
    }
  `;

  console.log('Initiating delivery for allocation:', allocationId);

  const response = await fetch(graphqlUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      query: mutation,
      variables: { id: allocationId },
    }),
  });

  if (!response.ok) {
    return { success: false, error: 'Failed to initiate delivery' };
  }

  const data = await response.json();
  
  if (data.errors) {
    console.error('GraphQL errors initiating delivery:', data.errors);
    return { success: false, error: data.errors[0]?.message || 'Unknown error' };
  }

  const result = data.data?.allocationStartDelivery;
  console.log('Delivery initiation result:', result);
  return { success: !!result?.id };
}

async function createTradeSafeAmendment(
  accessToken: string, 
  allocationId: string,
  newValue: number,
  comment?: string
): Promise<{ success: boolean; error?: string; amendmentId?: string }> {
  const isProduction = (Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production') === 'production';
  const graphqlUrl = isProduction
    ? 'https://api.tradesafe.co.za/graphql'
    : 'https://api-developer.tradesafe.dev/graphql';

  const mutation = `
    mutation AmendmentCreate($allocationId: ID!, $input: AmendmentInput!) {
      amendmentCreate(allocationId: $allocationId, input: $input) {
        id
        state
      }
    }
  `;

  const input: any = {
    value: newValue // Always required by TradeSafe
  };
  if (comment) {
    input.comment = comment;
  }

  console.log('Creating TradeSafe amendment:', { allocationId, input });

  const response = await fetch(graphqlUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      query: mutation,
      variables: { allocationId, input },
    }),
  });

  if (!response.ok) {
    return { success: false, error: 'Failed to create amendment on TradeSafe' };
  }

  const data = await response.json();
  
  if (data.errors) {
    console.error('GraphQL errors:', data.errors);
    return { success: false, error: data.errors[0]?.message || 'Unknown error' };
  }

  const result = data.data?.amendmentCreate;
  return { 
    success: !!result?.id, 
    amendmentId: result?.id,
    error: result ? undefined : 'No amendment ID returned'
  };
}

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const REWARD_AMOUNT = 50; // R50 reward for both parties

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { userId } = await req.json();

    if (!userId) {
      return new Response(
        JSON.stringify({ error: 'userId is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const serviceClient = createClient(supabaseUrl, serviceRoleKey);

    console.log(`Processing referral reward for user: ${userId}`);

    // Check if this user was referred and hasn't received reward yet
    const { data: referral, error: referralError } = await serviceClient
      .from('referrals')
      .select('*')
      .eq('referred_id', userId)
      .eq('status', 'signed_up')
      .single();

    if (referralError || !referral) {
      console.log('No eligible referral found for user:', userId);
      return new Response(
        JSON.stringify({ success: false, message: 'No eligible referral found' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if this is the user's first completed task
    const { count: completedTaskCount, error: taskCountError } = await serviceClient
      .from('tasks')
      .select('id', { count: 'exact', head: true })
      .eq('client_id', userId)
      .eq('status', 'completed');

    if (taskCountError) {
      console.error('Error checking completed tasks:', taskCountError);
      throw taskCountError;
    }

    // Only award if this is exactly their first completed task
    if (completedTaskCount !== 1) {
      console.log(`User has ${completedTaskCount} completed tasks, not first task`);
      return new Response(
        JSON.stringify({ success: false, message: 'Not first completed task' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('First task completed! Awarding referral rewards...');

    // Get wallets for both users
    const { data: referredWallet, error: referredWalletError } = await serviceClient
      .from('wallets')
      .select('id')
      .eq('user_id', userId)
      .single();

    const { data: referrerWallet, error: referrerWalletError } = await serviceClient
      .from('wallets')
      .select('id')
      .eq('user_id', referral.referrer_id)
      .single();

    if (referredWalletError || !referredWallet) {
      console.error('Referred user wallet not found:', referredWalletError);
      throw new Error('Referred user wallet not found');
    }

    if (referrerWalletError || !referrerWallet) {
      console.error('Referrer wallet not found:', referrerWalletError);
      throw new Error('Referrer wallet not found');
    }

    // Award R50 to referred user
    const { error: referredLedgerError } = await serviceClient
      .from('wallet_ledger')
      .insert({
        wallet_id: referredWallet.id,
        amount: REWARD_AMOUNT,
        type: 'top_up',
        ref_type: 'referral_reward',
        ref_id: referral.id,
        meta: { reason: 'Referral reward - completed first task' }
      });

    if (referredLedgerError) {
      console.error('Error creating referred user ledger entry:', referredLedgerError);
      throw referredLedgerError;
    }

    // Update referred user's wallet balance
    await serviceClient.rpc('update_wallet_balance', {
      user_uuid: userId,
      amount_change: REWARD_AMOUNT
    });

    // Award R50 to referrer
    const { error: referrerLedgerError } = await serviceClient
      .from('wallet_ledger')
      .insert({
        wallet_id: referrerWallet.id,
        amount: REWARD_AMOUNT,
        type: 'top_up',
        ref_type: 'referral_reward',
        ref_id: referral.id,
        meta: { reason: 'Referral reward - friend completed first task' }
      });

    if (referrerLedgerError) {
      console.error('Error creating referrer ledger entry:', referrerLedgerError);
      throw referrerLedgerError;
    }

    // Update referrer's wallet balance
    await serviceClient.rpc('update_wallet_balance', {
      user_uuid: referral.referrer_id,
      amount_change: REWARD_AMOUNT
    });

    // Update referral status to rewarded
    const { error: updateError } = await serviceClient
      .from('referrals')
      .update({
        status: 'rewarded',
        reward_amount: REWARD_AMOUNT,
        reward_claimed: true,
        converted_at: new Date().toISOString()
      })
      .eq('id', referral.id);

    if (updateError) {
      console.error('Error updating referral status:', updateError);
      throw updateError;
    }

    // Notify both users
    await serviceClient.rpc('create_notification', {
      p_user_id: userId,
      p_type: 'task_completed',
      p_title: 'Referral Reward!',
      p_message: `You earned R${REWARD_AMOUNT} for completing your first task! Thanks for joining through a referral.`,
      p_metadata: { referral_reward: true, amount: REWARD_AMOUNT }
    });

    await serviceClient.rpc('create_notification', {
      p_user_id: referral.referrer_id,
      p_type: 'task_completed',
      p_title: 'Referral Reward!',
      p_message: `Your friend completed their first task! You earned R${REWARD_AMOUNT}.`,
      p_metadata: { referral_reward: true, amount: REWARD_AMOUNT }
    });

    console.log('Referral rewards processed successfully');

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Referral rewards awarded',
        rewardAmount: REWARD_AMOUNT 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error processing referral reward:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

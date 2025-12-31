import { AdminLayout } from '@/components/admin/AdminLayout';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { useAdminReferrals, useProcessReferralReward } from '@/hooks/useAdminFinance';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RefreshCw, Gift, Users, DollarSign } from 'lucide-react';
import { format } from 'date-fns';
import { Card, CardContent } from '@/components/ui/card';

const ReferralsManagement = () => {
  const { data: referrals, isLoading, refetch } = useAdminReferrals();
  const processReward = useProcessReferralReward();

  const getStatusBadge = (status: string, rewardClaimed: boolean) => {
    if (rewardClaimed) {
      return <Badge className="bg-green-500/20 text-green-500">Claimed</Badge>;
    }
    switch (status) {
      case 'pending':
        return <Badge className="bg-yellow-500/20 text-yellow-500">Pending</Badge>;
      case 'signed_up':
        return <Badge className="bg-blue-500/20 text-blue-500">Signed Up</Badge>;
      case 'completed':
        return <Badge className="bg-green-500/20 text-green-500">Completed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const columns = [
    {
      key: 'referral_code',
      header: 'Code',
      render: (referral: any) => (
        <code className="bg-muted px-2 py-1 rounded text-sm font-mono">
          {referral.referral_code}
        </code>
      ),
    },
    {
      key: 'referrer_id',
      header: 'Referrer',
      render: (referral: any) => (
        <span className="text-xs font-mono text-muted-foreground">
          {referral.referrer_id.slice(0, 8)}...
        </span>
      ),
    },
    {
      key: 'referred_id',
      header: 'Referred User',
      render: (referral: any) => (
        referral.referred_id ? (
          <span className="text-xs font-mono text-muted-foreground">
            {referral.referred_id.slice(0, 8)}...
          </span>
        ) : (
          <span className="text-muted-foreground">—</span>
        )
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (referral: any) => getStatusBadge(referral.status, referral.reward_claimed),
    },
    {
      key: 'reward_amount',
      header: 'Reward',
      render: (referral: any) => (
        <span className="font-medium">
          R{referral.reward_amount || 0}
        </span>
      ),
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (referral: any) => (
        <span className="text-sm text-muted-foreground">
          {format(new Date(referral.created_at), 'dd MMM yyyy')}
        </span>
      ),
    },
    {
      key: 'converted_at',
      header: 'Converted',
      render: (referral: any) => (
        referral.converted_at ? (
          <span className="text-sm text-muted-foreground">
            {format(new Date(referral.converted_at), 'dd MMM yyyy')}
          </span>
        ) : (
          <span className="text-muted-foreground">—</span>
        )
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (referral: any) => (
        referral.referred_id && !referral.reward_claimed && referral.reward_amount > 0 && (
          <Button 
            size="sm" 
            onClick={() => processReward.mutate(referral.id)}
            disabled={processReward.isPending}
          >
            <Gift className="h-4 w-4 mr-1" /> Process Reward
          </Button>
        )
      ),
    },
  ];

  const totalReferrals = referrals?.length || 0;
  const converted = referrals?.filter(r => r.referred_id).length || 0;
  const pendingRewards = referrals?.filter(r => r.referred_id && !r.reward_claimed && r.reward_amount > 0).length || 0;
  const totalRewards = referrals?.filter(r => r.reward_claimed).reduce((sum, r) => sum + (r.reward_amount || 0), 0) || 0;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Referrals Management</h1>
            <p className="text-muted-foreground">Track and manage referral program</p>
          </div>
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Users className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Codes</p>
                  <p className="text-2xl font-bold">{totalReferrals}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-500/10 rounded-lg">
                  <Users className="h-5 w-5 text-green-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Conversions</p>
                  <p className="text-2xl font-bold">{converted}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-yellow-500/10 rounded-lg">
                  <Gift className="h-5 w-5 text-yellow-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Pending Rewards</p>
                  <p className="text-2xl font-bold">{pendingRewards}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-500/10 rounded-lg">
                  <DollarSign className="h-5 w-5 text-blue-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Paid</p>
                  <p className="text-2xl font-bold">R{totalRewards}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <AdminDataTable
          columns={columns}
          data={referrals || []}
          isLoading={isLoading}
          searchPlaceholder="Search referrals..."
          searchKeys={['referral_code', 'referrer_id', 'referred_id'] as any}
        />
      </div>
    </AdminLayout>
  );
};

export default ReferralsManagement;

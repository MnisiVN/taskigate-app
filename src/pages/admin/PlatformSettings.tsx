import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { useAdminPlatformSettings, useUpdatePlatformSetting } from '@/hooks/useAdminSettings';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { RefreshCw, Save, Settings, DollarSign, Shield, Bell } from 'lucide-react';
import { toast } from 'sonner';

const PlatformSettings = () => {
  const { data, isLoading, refetch } = useAdminPlatformSettings();
  const updateSetting = useUpdatePlatformSetting();

  const [localSettings, setLocalSettings] = useState<Record<string, any>>({});

  const handleSave = (key: string, value: any) => {
    updateSetting.mutate({ key, value }, {
      onSuccess: () => {
        toast.success(`${key} updated`);
      }
    });
  };

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <Skeleton className="h-10 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Skeleton className="h-48" />
            <Skeleton className="h-48" />
            <Skeleton className="h-48" />
            <Skeleton className="h-48" />
          </div>
        </div>
      </AdminLayout>
    );
  }

  const settings = data?.settings || {};

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Platform Settings</h1>
            <p className="text-muted-foreground">Configure global platform settings</p>
          </div>
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Financial Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Financial Settings
              </CardTitle>
              <CardDescription>Configure platform fees and financial parameters</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Platform Fee (%)</Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    type="number"
                    defaultValue={settings.platform_fee_percent || 10}
                    onChange={(e) => setLocalSettings({ ...localSettings, platform_fee_percent: Number(e.target.value) })}
                    min={0}
                    max={100}
                  />
                  <Button 
                    size="sm"
                    onClick={() => handleSave('platform_fee_percent', localSettings.platform_fee_percent || settings.platform_fee_percent || 10)}
                  >
                    <Save className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div>
                <Label>Minimum Task Budget (R)</Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    type="number"
                    defaultValue={settings.min_task_budget || 100}
                    onChange={(e) => setLocalSettings({ ...localSettings, min_task_budget: Number(e.target.value) })}
                    min={0}
                  />
                  <Button 
                    size="sm"
                    onClick={() => handleSave('min_task_budget', localSettings.min_task_budget || settings.min_task_budget || 100)}
                  >
                    <Save className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div>
                <Label>Referral Reward (R)</Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    type="number"
                    defaultValue={settings.referral_reward || 50}
                    onChange={(e) => setLocalSettings({ ...localSettings, referral_reward: Number(e.target.value) })}
                    min={0}
                  />
                  <Button 
                    size="sm"
                    onClick={() => handleSave('referral_reward', localSettings.referral_reward || settings.referral_reward || 50)}
                  >
                    <Save className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Security Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Security Settings
              </CardTitle>
              <CardDescription>Configure security and verification requirements</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Require KYC for Taskers</Label>
                  <p className="text-sm text-muted-foreground">Must verify identity before bidding</p>
                </div>
                <Switch
                  checked={settings.require_tasker_kyc ?? true}
                  onCheckedChange={(checked) => handleSave('require_tasker_kyc', checked)}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>Require KYC for Clients</Label>
                  <p className="text-sm text-muted-foreground">Must verify before posting tasks</p>
                </div>
                <Switch
                  checked={settings.require_client_kyc ?? false}
                  onCheckedChange={(checked) => handleSave('require_client_kyc', checked)}
                />
              </div>
              <div>
                <Label>Strike Limit Before Suspension</Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    type="number"
                    defaultValue={settings.strike_limit || 3}
                    onChange={(e) => setLocalSettings({ ...localSettings, strike_limit: Number(e.target.value) })}
                    min={1}
                  />
                  <Button 
                    size="sm"
                    onClick={() => handleSave('strike_limit', localSettings.strike_limit || settings.strike_limit || 3)}
                  >
                    <Save className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Task Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Task Settings
              </CardTitle>
              <CardDescription>Configure task behavior and limits</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Exclusive Window (hours)</Label>
                <p className="text-sm text-muted-foreground mb-1">Preferred tasker exclusive bidding period</p>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    defaultValue={settings.exclusive_window_hours || 24}
                    onChange={(e) => setLocalSettings({ ...localSettings, exclusive_window_hours: Number(e.target.value) })}
                    min={0}
                  />
                  <Button 
                    size="sm"
                    onClick={() => handleSave('exclusive_window_hours', localSettings.exclusive_window_hours || settings.exclusive_window_hours || 24)}
                  >
                    <Save className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div>
                <Label>Auto-Approve Completion (days)</Label>
                <p className="text-sm text-muted-foreground mb-1">Days before auto-approving completion</p>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    defaultValue={settings.auto_approve_days || 3}
                    onChange={(e) => setLocalSettings({ ...localSettings, auto_approve_days: Number(e.target.value) })}
                    min={1}
                  />
                  <Button 
                    size="sm"
                    onClick={() => handleSave('auto_approve_days', localSettings.auto_approve_days || settings.auto_approve_days || 3)}
                  >
                    <Save className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Notification Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Notifications
              </CardTitle>
              <CardDescription>Configure notification preferences</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Enable Push Notifications</Label>
                  <p className="text-sm text-muted-foreground">Send push notifications to users</p>
                </div>
                <Switch
                  checked={settings.push_notifications_enabled ?? true}
                  onCheckedChange={(checked) => handleSave('push_notifications_enabled', checked)}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>Maintenance Mode</Label>
                  <p className="text-sm text-muted-foreground">Show maintenance message to users</p>
                </div>
                <Switch
                  checked={settings.maintenance_mode ?? false}
                  onCheckedChange={(checked) => handleSave('maintenance_mode', checked)}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
};

export default PlatformSettings;

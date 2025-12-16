import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Bell, Mail, Smartphone, Loader2 } from "lucide-react";
import { usePushNotifications } from "@/hooks/usePushNotifications";

interface NotificationSettings {
  email_new_bid: boolean;
  email_bid_accepted: boolean;
  email_task_completed: boolean;
  email_new_message: boolean;
  push_new_bid: boolean;
  push_bid_accepted: boolean;
  push_task_completed: boolean;
  push_new_message: boolean;
}

export const NotificationsSettingsTab = () => {
  const { toast } = useToast();
  const { 
    isSupported, 
    permission, 
    isSubscribed, 
    isLoading: pushLoading, 
    toggle: togglePush 
  } = usePushNotifications();
  
  const [settings, setSettings] = useState<NotificationSettings>({
    email_new_bid: true,
    email_bid_accepted: true,
    email_task_completed: true,
    email_new_message: true,
    push_new_bid: true,
    push_bid_accepted: true,
    push_task_completed: true,
    push_new_message: true,
  });
  const [loading, setLoading] = useState(false);

  const handleToggle = (key: keyof NotificationSettings) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      // In a real app, save to profiles or notification_settings table
      toast({
        title: "Settings saved",
        description: "Your notification preferences have been updated.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save notification settings.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Notification Settings</h2>
        <p className="text-muted-foreground">
          Manage how you receive notifications about your tasks and activity.
        </p>
      </div>

      {/* Push Notification Permission */}
      {isSupported && (
        <Card className="p-6 border-primary/20 bg-primary/5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-primary/10">
                <Smartphone className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">Push Notifications</h3>
                <p className="text-sm text-muted-foreground">
                  {permission === 'denied' 
                    ? 'Blocked in browser settings' 
                    : isSubscribed 
                      ? 'Enabled - You will receive instant updates'
                      : 'Enable to get instant updates on your device'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {pushLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              <Switch
                checked={isSubscribed}
                onCheckedChange={togglePush}
                disabled={pushLoading || permission === 'denied'}
              />
            </div>
          </div>
        </Card>
      )}

      {/* Email Notifications */}
      <Card className="p-6">
        <div className="flex items-center gap-3 mb-6">
          <Mail className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Email Notifications</h3>
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="email_new_bid" className="flex-1 cursor-pointer">
              <div className="font-medium">New Bids</div>
              <div className="text-sm text-muted-foreground">
                Get notified when someone places a bid on your task
              </div>
            </Label>
            <Switch
              id="email_new_bid"
              checked={settings.email_new_bid}
              onCheckedChange={() => handleToggle("email_new_bid")}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="email_bid_accepted" className="flex-1 cursor-pointer">
              <div className="font-medium">Bid Accepted</div>
              <div className="text-sm text-muted-foreground">
                Get notified when your bid is accepted
              </div>
            </Label>
            <Switch
              id="email_bid_accepted"
              checked={settings.email_bid_accepted}
              onCheckedChange={() => handleToggle("email_bid_accepted")}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="email_task_completed" className="flex-1 cursor-pointer">
              <div className="font-medium">Task Completed</div>
              <div className="text-sm text-muted-foreground">
                Get notified when a task is marked as complete
              </div>
            </Label>
            <Switch
              id="email_task_completed"
              checked={settings.email_task_completed}
              onCheckedChange={() => handleToggle("email_task_completed")}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="email_new_message" className="flex-1 cursor-pointer">
              <div className="font-medium">New Messages</div>
              <div className="text-sm text-muted-foreground">
                Get notified when you receive a new message
              </div>
            </Label>
            <Switch
              id="email_new_message"
              checked={settings.email_new_message}
              onCheckedChange={() => handleToggle("email_new_message")}
            />
          </div>
        </div>
      </Card>

      {/* Push Notifications */}
      <Card className="p-6">
        <div className="flex items-center gap-3 mb-6">
          <Bell className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Push Notifications</h3>
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="push_new_bid" className="flex-1 cursor-pointer">
              <div className="font-medium">New Bids</div>
              <div className="text-sm text-muted-foreground">
                Instant notifications for new bids
              </div>
            </Label>
            <Switch
              id="push_new_bid"
              checked={settings.push_new_bid}
              onCheckedChange={() => handleToggle("push_new_bid")}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="push_bid_accepted" className="flex-1 cursor-pointer">
              <div className="font-medium">Bid Accepted</div>
              <div className="text-sm text-muted-foreground">
                Instant notifications when your bid is accepted
              </div>
            </Label>
            <Switch
              id="push_bid_accepted"
              checked={settings.push_bid_accepted}
              onCheckedChange={() => handleToggle("push_bid_accepted")}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="push_task_completed" className="flex-1 cursor-pointer">
              <div className="font-medium">Task Completed</div>
              <div className="text-sm text-muted-foreground">
                Instant notifications for task completion
              </div>
            </Label>
            <Switch
              id="push_task_completed"
              checked={settings.push_task_completed}
              onCheckedChange={() => handleToggle("push_task_completed")}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="push_new_message" className="flex-1 cursor-pointer">
              <div className="font-medium">New Messages</div>
              <div className="text-sm text-muted-foreground">
                Instant notifications for new messages
              </div>
            </Label>
            <Switch
              id="push_new_message"
              checked={settings.push_new_message}
              onCheckedChange={() => handleToggle("push_new_message")}
            />
          </div>
        </div>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={loading}>
          {loading ? "Saving..." : "Save Preferences"}
        </Button>
      </div>
    </div>
  );
};

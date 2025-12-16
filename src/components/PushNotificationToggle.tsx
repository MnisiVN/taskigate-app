import { Bell, BellOff, Loader2 } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { cn } from '@/lib/utils';

interface PushNotificationToggleProps {
  variant?: 'switch' | 'button';
  className?: string;
  showLabel?: boolean;
}

export function PushNotificationToggle({
  variant = 'switch',
  className,
  showLabel = true,
}: PushNotificationToggleProps) {
  const {
    isSupported,
    permission,
    isSubscribed,
    isLoading,
    toggle,
  } = usePushNotifications();

  if (!isSupported) {
    return null;
  }

  if (permission === 'denied') {
    return (
      <div className={cn("flex items-center gap-2 text-muted-foreground text-sm", className)}>
        <BellOff className="h-4 w-4" />
        {showLabel && <span>Notifications blocked in browser</span>}
      </div>
    );
  }

  if (variant === 'button') {
    return (
      <Button
        variant={isSubscribed ? 'secondary' : 'default'}
        size="sm"
        onClick={toggle}
        disabled={isLoading}
        className={className}
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin mr-2" />
        ) : isSubscribed ? (
          <BellOff className="h-4 w-4 mr-2" />
        ) : (
          <Bell className="h-4 w-4 mr-2" />
        )}
        {isSubscribed ? 'Disable Notifications' : 'Enable Notifications'}
      </Button>
    );
  }

  return (
    <div className={cn("flex items-center justify-between gap-3", className)}>
      {showLabel && (
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm">Push Notifications</span>
        </div>
      )}
      <div className="flex items-center gap-2">
        {isLoading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
        <Switch
          checked={isSubscribed}
          onCheckedChange={toggle}
          disabled={isLoading}
        />
      </div>
    </div>
  );
}

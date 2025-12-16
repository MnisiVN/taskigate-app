import { useOfflineStatus, useServiceWorker } from '@/hooks/useOfflineStatus';
import { WifiOff, RefreshCw, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function OfflineIndicator() {
  const { isOnline } = useOfflineStatus();
  const { updateAvailable, applyUpdate } = useServiceWorker();

  if (isOnline && !updateAvailable) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-[100] animate-fade-in">
      {!isOnline && (
        <div className="bg-warning text-warning-foreground px-4 py-2 flex items-center justify-center gap-2 text-sm">
          <WifiOff className="h-4 w-4" />
          <span>You're offline. Some features may be limited.</span>
        </div>
      )}
      
      {updateAvailable && isOnline && (
        <div className="bg-primary text-primary-foreground px-4 py-2 flex items-center justify-center gap-3 text-sm">
          <Download className="h-4 w-4" />
          <span>A new version is available</span>
          <Button
            size="sm"
            variant="secondary"
            onClick={applyUpdate}
            className="h-7 text-xs"
          >
            <RefreshCw className="h-3 w-3 mr-1" />
            Update now
          </Button>
        </div>
      )}
    </div>
  );
}

// Offline fallback component for data that couldn't be loaded
export function OfflineFallback({ 
  message = "This content is not available offline",
  onRetry,
}: { 
  message?: string;
  onRetry?: () => void;
}) {
  const { isOnline } = useOfflineStatus();

  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
        <WifiOff className="w-8 h-8 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-semibold mb-2">
        {isOnline ? "Failed to load" : "You're offline"}
      </h3>
      <p className="text-sm text-muted-foreground mb-4 max-w-xs">
        {message}
      </p>
      {onRetry && (
        <Button onClick={onRetry} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Try again
        </Button>
      )}
    </div>
  );
}

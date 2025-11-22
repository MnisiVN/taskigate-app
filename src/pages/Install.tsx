import { TopNav } from "@/components/TopNav";
import { BottomNav } from "@/components/BottomNav";
import { Button } from "@/components/ui/button";
import { Smartphone, Download, CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";

export default function Install() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    console.log('🔍 PWA Install: Checking installation status...');
    
    // Check if app is already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      console.log('✅ PWA Install: App is already installed');
      setIsInstalled(true);
      return;
    }

    // Check if running as PWA on iOS
    if ((window.navigator as any).standalone) {
      console.log('✅ PWA Install: Running as standalone (iOS)');
      setIsInstalled(true);
      return;
    }

    console.log('⏳ PWA Install: Waiting for beforeinstallprompt event...');
    console.log('💡 PWA Install: If event doesn\'t fire, you may need to:', 
      '\n  1. Interact with the page for 30+ seconds',
      '\n  2. Clear site data and reload',
      '\n  3. Use browser menu to install manually');

    // Capture the beforeinstallprompt event
    const handler = (e: Event) => {
      console.log('✅ PWA Install: beforeinstallprompt event fired!');
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handler);

    // Also listen for appinstalled event
    const installedHandler = () => {
      console.log('✅ PWA Install: App was installed');
      setIsInstalled(true);
    };

    window.addEventListener('appinstalled', installedHandler);

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('appinstalled', installedHandler);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      return;
    }

    // Show the install prompt
    deferredPrompt.prompt();

    // Wait for the user to respond to the prompt
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === 'accepted') {
      setIsInstalled(true);
    }

    // Clear the deferredPrompt
    setDeferredPrompt(null);
  };

  return (
    <div className="min-h-screen pb-16 bg-background">
      <TopNav userName="Ntsako" />

      <main className="max-w-lg mx-auto px-4 py-8 space-y-8">
        {/* Header */}
        <div className="text-center space-y-3 animate-fade-in">
          <div className="w-24 h-24 mx-auto bg-gradient-to-br from-primary to-primary/60 rounded-3xl flex items-center justify-center shadow-lg">
            <Smartphone className="w-12 h-12 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">
            Install Taskigate
          </h1>
          <p className="text-muted-foreground text-sm">
            Get the full app experience on your device
          </p>
        </div>

        {/* Installation Status */}
        {isInstalled ? (
          <div className="bg-accent/10 border-2 border-accent rounded-2xl p-6 space-y-3 animate-fade-in">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-8 h-8 text-accent flex-shrink-0" />
              <div>
                <h2 className="font-semibold text-foreground">App Installed!</h2>
                <p className="text-sm text-muted-foreground">
                  You can now use Taskigate from your home screen
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Install Button */}
            {deferredPrompt && (
              <Button
                onClick={handleInstallClick}
                size="lg"
                className="w-full h-14 text-base font-semibold"
              >
                <Download className="w-5 h-5 mr-2" />
                Install App
              </Button>
            )}

            {/* Manual Installation Instructions */}
            <div className="bg-card border-2 border-border rounded-2xl p-6 space-y-4">
              <h2 className="font-semibold text-foreground">How to Install</h2>
              
              {/* iOS Instructions */}
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  📱 iPhone/iPad (Safari)
                </h3>
                <ol className="text-sm text-muted-foreground space-y-2 list-decimal list-inside">
                  <li>Tap the Share button at the bottom of Safari</li>
                  <li>Scroll down and tap "Add to Home Screen"</li>
                  <li>Tap "Add" in the top right corner</li>
                </ol>
              </div>

              {/* Android Instructions */}
              <div className="space-y-2 pt-4 border-t border-border">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  🤖 Android (Chrome)
                </h3>
                <ol className="text-sm text-muted-foreground space-y-2 list-decimal list-inside">
                  <li>Tap the menu (three dots) in the top right</li>
                  <li>Tap "Add to Home screen" or "Install app"</li>
                  <li>Tap "Add" or "Install" to confirm</li>
                </ol>
              </div>
            </div>
          </div>
        )}

        {/* Benefits */}
        <div className="space-y-3">
          <h2 className="font-semibold text-foreground">Why Install?</h2>
          <div className="grid gap-3">
            <div className="bg-card border border-border rounded-xl p-4 flex gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <CheckCircle2 className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-sm text-foreground mb-1">Quick Access</h3>
                <p className="text-xs text-muted-foreground">
                  Launch directly from your home screen
                </p>
              </div>
            </div>

            <div className="bg-card border border-border rounded-xl p-4 flex gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <CheckCircle2 className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-sm text-foreground mb-1">Works Offline</h3>
                <p className="text-xs text-muted-foreground">
                  Access your tasks even without internet
                </p>
              </div>
            </div>

            <div className="bg-card border border-border rounded-xl p-4 flex gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <CheckCircle2 className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-sm text-foreground mb-1">Faster Performance</h3>
                <p className="text-xs text-muted-foreground">
                  Optimized loading and smooth experience
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}

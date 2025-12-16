import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { User, Lock, Globe, Shield, LogOut, ArrowLeft } from "lucide-react";
import { ResponsiveShell } from "@/components/layout/ResponsiveShell";

const Settings = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
      navigate('/auth');
      toast({
        title: "Signed out",
        description: "You have been successfully signed out.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to sign out. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <ResponsiveShell hideBottomNav>
      <div className="min-h-screen bg-background">
        {/* Mobile Header */}
        <div className="bg-background border-b border-border sticky top-0 z-10 lg:hidden">
          <div className="flex items-center gap-2 p-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="shrink-0 h-9 w-9"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <span className="text-base font-normal text-foreground">Settings</span>
          </div>
        </div>

        {/* Desktop Header */}
        <div className="hidden lg:block border-b border-border bg-card px-6 py-4">
          <h1 className="text-2xl font-bold text-foreground">Account Settings</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage your account preferences and security</p>
        </div>
        
        <main className="px-4 py-6 lg:px-6 lg:py-6">
          <div className="max-w-4xl mx-auto lg:grid lg:grid-cols-2 lg:gap-6">
            <div className="space-y-4">
              <Card className="divide-y">
                <button className="w-full p-4 flex items-center gap-4 hover:bg-accent/5 transition-colors text-left">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <User className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">Account Information</p>
                    <p className="text-sm text-muted-foreground">Update your personal details</p>
                  </div>
                </button>

                <button className="w-full p-4 flex items-center gap-4 hover:bg-accent/5 transition-colors text-left">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Lock className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">Privacy & Security</p>
                    <p className="text-sm text-muted-foreground">Manage your privacy settings</p>
                  </div>
                </button>
              </Card>
            </div>

            <div className="space-y-4 mt-4 lg:mt-0">
              <Card className="divide-y">
                <button className="w-full p-4 flex items-center gap-4 hover:bg-accent/5 transition-colors text-left">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Globe className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">Language & Region</p>
                    <p className="text-sm text-muted-foreground">English (South Africa)</p>
                  </div>
                </button>

                <button className="w-full p-4 flex items-center gap-4 hover:bg-accent/5 transition-colors text-left">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Shield className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">Terms & Policies</p>
                    <p className="text-sm text-muted-foreground">Review our terms and conditions</p>
                  </div>
                </button>
              </Card>

              <Button 
                variant="destructive" 
                className="w-full gap-2"
                onClick={handleSignOut}
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
            </div>
          </div>
        </main>
      </div>
    </ResponsiveShell>
  );
};

export default Settings;
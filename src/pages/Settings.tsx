import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { User, Lock, Globe, Shield, LogOut, ArrowLeft } from "lucide-react";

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
    <div className="min-h-screen bg-background">
      <div className="bg-primary backdrop-blur-sm border-b border-primary-foreground/20 sticky top-0 z-10">
        <div className="flex items-center gap-3 p-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/profile')}
            className="shrink-0 h-9 w-9 text-primary-foreground hover:bg-primary-foreground/10"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-semibold text-primary-foreground">Settings</h1>
        </div>
      </div>
      
      <main className="container mx-auto px-4 py-6 max-w-2xl">

        <Card className="divide-y mb-6">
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
      </main>
    </div>
  );
};

export default Settings;

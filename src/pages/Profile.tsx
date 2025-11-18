import { useNavigate } from "react-router-dom";
import { BottomNav } from "@/components/BottomNav";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  ShieldCheck, Pencil, Settings, Wallet, LineChart,
  MessageSquare, HelpCircle, LogOut, Star, MapPin,
  Phone, Mail, Loader2
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface Profile {
  user_id: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  location: string | null;
  phone: string | null;
  rating: number | null;
  total_reviews: number | null;
  kyc_status: string | null;
  role: string;
}

interface Wallet {
  balance: number;
  currency: string;
}

export default function Profile() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState<string>("");
  const [userEmail, setUserEmail] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string>("");
  const [userInitials, setUserInitials] = useState<string>("");
  const [userRole, setUserRole] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        navigate("/auth");
        return;
      }

      setUserEmail(session.user.email || "");

      // Fetch all roles from user_roles table
      const { data: roleData } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id);
      
      // If user has multiple roles, prioritize tasker > admin > client
      if (roleData && roleData.length > 0) {
        const roles = roleData.map(r => r.role);
        if (roles.includes('tasker')) {
          setUserRole('tasker');
        } else if (roles.includes('admin')) {
          setUserRole('admin');
        } else {
          setUserRole(roles[0]);
        }
      } else {
        setUserRole('client');
      }

      // Fetch profile data
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", session.user.id)
        .single();

      if (profileData) {
        setProfile(profileData as Profile);
        
        const fullName = profileData.first_name && profileData.last_name
          ? `${profileData.first_name} ${profileData.last_name}`
          : session.user.email?.split('@')[0] || 'User';
        
        setUserName(fullName);
        
        const initials = profileData.first_name && profileData.last_name
          ? `${profileData.first_name[0]}${profileData.last_name[0]}`.toUpperCase()
          : session.user.email?.[0].toUpperCase() || 'U';
        
        setUserInitials(initials);
        setAvatarUrl(profileData.avatar_url || "");
      }

      // Fetch wallet data
      const { data: walletData } = await supabase
        .from("wallets")
        .select("balance, currency")
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (walletData) {
        setWallet(walletData);
      } else {
        // Create wallet if it doesn't exist
        const { data: newWallet, error: walletError } = await supabase
          .from("wallets")
          .insert({ user_id: session.user.id, balance: 0, currency: "ZAR" })
          .select("balance, currency")
          .single();

        if (newWallet && !walletError) {
          setWallet(newWallet);
        }
      }
    } catch (error) {
      console.error("Error loading user data:", error);
      toast({
        title: "Error",
        description: "Failed to load profile data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  const isTasker = userRole === 'tasker';

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20 bg-background">
      {/* Header with gradient */}
      <div className="bg-gradient-to-br from-primary via-primary to-primary/80 text-primary-foreground px-6 pt-8 pb-24 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary-foreground/10 rounded-full -translate-y-32 translate-x-32" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-primary-foreground/10 rounded-full translate-y-24 -translate-x-24" />
        
        <div className="relative z-10">
          <div className="flex justify-between items-start mb-6">
            <h1 className="text-2xl font-bold">Profile</h1>
            <Button 
              variant="ghost" 
              size="icon"
              className="text-primary-foreground hover:bg-primary-foreground/20"
              onClick={() => toast({ title: "Coming soon", description: "Settings page under development" })}
            >
              <Settings className="h-5 w-5" />
            </Button>
          </div>

          {/* Profile Card */}
          <Card className="bg-card/95 backdrop-blur-sm border-border p-6">
            <div className="flex items-start gap-4">
              <div className="relative">
                <Avatar className="h-20 w-20 border-4 border-primary/20">
                  <AvatarImage src={avatarUrl} />
                  <AvatarFallback className="bg-primary text-primary-foreground text-xl">
                    {userInitials}
                  </AvatarFallback>
                </Avatar>
                {profile?.kyc_status === 'verified' && (
                  <div className="absolute -bottom-1 -right-1 bg-success rounded-full p-1">
                    <ShieldCheck className="h-4 w-4 text-success-foreground" />
                  </div>
                )}
              </div>

              <div className="flex-1">
                <h2 className="text-xl font-bold mb-1">{userName}</h2>
                <p className="text-sm text-muted-foreground mb-2">
                  {isTasker ? 'Professional Tasker' : 'Client'}
                </p>
                
                <div className="flex flex-wrap gap-2">
                  {profile?.kyc_status === 'verified' && (
                    <Badge variant="secondary" className="gap-1">
                      <ShieldCheck className="h-3 w-3" />
                      Verified
                    </Badge>
                  )}
                  {isTasker && profile?.rating && (
                    <Badge variant="outline" className="gap-1">
                      <Star className="h-3 w-3 fill-current text-warning" />
                      {profile.rating.toFixed(1)}
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            {/* Contact Info */}
            <div className="mt-6 space-y-3">
              {profile?.location && (
                <div className="flex items-center gap-3 text-sm">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <span>{profile.location}</span>
                </div>
              )}
              {profile?.phone && (
                <div className="flex items-center gap-3 text-sm">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span>{profile.phone}</span>
                </div>
              )}
              {userEmail && (
                <div className="flex items-center gap-3 text-sm">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span>{userEmail}</span>
                </div>
              )}
            </div>

            <Button className="w-full mt-6" variant="outline">
              <Pencil className="h-4 w-4 mr-2" />
              Edit Profile
            </Button>
          </Card>
        </div>
      </div>

      {/* Stats Section */}
      <div className="px-6 -mt-12 relative z-20 mb-6">
        <Card className="p-6">
          <h3 className="font-semibold mb-4">Statistics</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-4 bg-muted/50 rounded-lg">
              <div className="text-2xl font-bold text-success">R{wallet?.balance?.toFixed(2) || '0.00'}</div>
              <div className="text-xs text-muted-foreground mt-1">Wallet Balance</div>
            </div>
            {isTasker && (
              <>
                <div className="text-center p-4 bg-muted/50 rounded-lg">
                  <div className="text-2xl font-bold text-warning">{profile?.rating?.toFixed(1) || '0.0'}</div>
                  <div className="text-xs text-muted-foreground mt-1">Rating</div>
                </div>
                <div className="text-center p-4 bg-muted/50 rounded-lg">
                  <div className="text-2xl font-bold">{profile?.total_reviews || 0}</div>
                  <div className="text-xs text-muted-foreground mt-1">Reviews</div>
                </div>
                <div className="text-center p-4 bg-muted/50 rounded-lg">
                  <div className="text-2xl font-bold text-primary">0</div>
                  <div className="text-xs text-muted-foreground mt-1">Tasks Done</div>
                </div>
              </>
            )}
            {!isTasker && (
              <>
                <div className="text-center p-4 bg-muted/50 rounded-lg">
                  <div className="text-2xl font-bold text-primary">0</div>
                  <div className="text-xs text-muted-foreground mt-1">Tasks Posted</div>
                </div>
                <div className="text-center p-4 bg-muted/50 rounded-lg">
                  <div className="text-2xl font-bold">0</div>
                  <div className="text-xs text-muted-foreground mt-1">Active</div>
                </div>
                <div className="text-center p-4 bg-muted/50 rounded-lg">
                  <div className="text-2xl font-bold">0</div>
                  <div className="text-xs text-muted-foreground mt-1">Completed</div>
                </div>
              </>
            )}
          </div>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="px-6 space-y-4">
        <h3 className="font-semibold text-sm text-muted-foreground">Quick Actions</h3>
        
        <Card className="divide-y">
          <button 
            className="w-full p-4 flex items-center gap-3 hover:bg-muted/50 transition-colors"
            onClick={() => toast({ title: "Coming soon", description: "Wallet page under development" })}
          >
            <div className="p-2 bg-primary/10 rounded-lg">
              <Wallet className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 text-left">
              <div className="font-medium">Wallet</div>
              <div className="text-xs text-muted-foreground">
                Balance: R{wallet?.balance?.toFixed(2) || '0.00'}
              </div>
            </div>
          </button>

          <button 
            className="w-full p-4 flex items-center gap-3 hover:bg-muted/50 transition-colors"
            onClick={() => navigate('/my-tasks')}
          >
            <div className="p-2 bg-success/10 rounded-lg">
              <LineChart className="h-5 w-5 text-success" />
            </div>
            <div className="flex-1 text-left">
              <div className="font-medium">My Tasks</div>
              <div className="text-xs text-muted-foreground">View all your tasks</div>
            </div>
          </button>

          <button 
            className="w-full p-4 flex items-center gap-3 hover:bg-muted/50 transition-colors"
            onClick={() => navigate('/messages')}
          >
            <div className="p-2 bg-warning/10 rounded-lg">
              <MessageSquare className="h-5 w-5 text-warning" />
            </div>
            <div className="flex-1 text-left">
              <div className="font-medium">Messages</div>
              <div className="text-xs text-muted-foreground">Chat with others</div>
            </div>
          </button>
        </Card>

        {/* Account Settings */}
        <Card className="divide-y">
          <button 
            className="w-full p-4 flex items-center gap-3 hover:bg-muted/50 transition-colors"
            onClick={() => toast({ title: "Coming soon", description: "Settings page under development" })}
          >
            <Settings className="h-5 w-5 text-muted-foreground" />
            <div className="flex-1 text-left font-medium">Settings</div>
          </button>

          <button 
            className="w-full p-4 flex items-center gap-3 hover:bg-muted/50 transition-colors"
            onClick={() => toast({ title: "Coming soon", description: "Help center under development" })}
          >
            <HelpCircle className="h-5 w-5 text-muted-foreground" />
            <div className="flex-1 text-left font-medium">Help & Support</div>
          </button>

          <button 
            className="w-full p-4 flex items-center gap-3 hover:bg-destructive/10 transition-colors text-destructive"
            onClick={handleLogout}
          >
            <LogOut className="h-5 w-5" />
            <div className="flex-1 text-left font-medium">Logout</div>
          </button>
        </Card>
      </div>

      <BottomNav />
    </div>
  );
}

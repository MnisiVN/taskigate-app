import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { BottomNav } from "@/components/BottomNav";
import {
  User,
  Wallet,
  Settings,
  Bell,
  FileText,
  HelpCircle,
  Shield,
  Star,
  LogOut,
  ChevronRight,
  Award,
  DollarSign,
  Heart,
  Calendar,
  AlertCircle,
  Loader2,
  TrendingUp,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const Profile = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [userName, setUserName] = useState<string>("");
  const [userEmail, setUserEmail] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string>("");
  const [userInitials, setUserInitials] = useState<string>("");
  const [userRole, setUserRole] = useState<string | null>(null);
  const [hasToken, setHasToken] = useState<boolean>(true);
  const [isGeneratingToken, setIsGeneratingToken] = useState<boolean>(false);
  const [stats, setStats] = useState({ stat1: 0, stat2: 0, stat3: 0 });

  useEffect(() => {
    const loadUserData = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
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

        const { data: profile } = await supabase
          .from("profiles")
          .select("first_name, last_name, avatar_url, tradesafe_token_id, rating")
          .eq("user_id", session.user.id)
          .single();

        if (profile) {
          const fullName = `${profile.first_name || ''} ${profile.last_name || ''}`.trim();
          setUserName(fullName || "User");
          setAvatarUrl(profile.avatar_url || "");
          const initials = `${profile.first_name?.[0] || ''}${profile.last_name?.[0] || ''}`.toUpperCase() || "U";
          setUserInitials(initials);
          setHasToken(!!profile.tradesafe_token_id);
        }

        // Fetch role-specific stats
        if (roleData && roleData.length > 0) {
          const roles = roleData.map(r => r.role);
          const isTasker = roles.includes('tasker');

          if (isTasker) {
            // Tasker stats: earnings, completed tasks, rating
            const { data: completedTasks } = await supabase
              .from('tasks')
              .select('id, budget', { count: 'exact' })
              .eq('status', 'completed')
              .in('id', 
                (await supabase
                  .from('bids')
                  .select('task_id')
                  .eq('tasker_id', session.user.id)
                  .eq('status', 'accepted')
                ).data?.map(b => b.task_id) || []
              );

            const totalEarnings = completedTasks?.reduce((sum, task) => sum + (task.budget || 0), 0) || 0;
            
            setStats({
              stat1: totalEarnings,
              stat2: completedTasks?.length || 0,
              stat3: profile.rating || 0
            });
          } else {
            // Client stats: total spent, tasks posted, tasks completed
            const { data: allTasks, count: totalPosted } = await supabase
              .from('tasks')
              .select('id, budget, status', { count: 'exact' })
              .eq('client_id', session.user.id);

            const completedTasks = allTasks?.filter(t => t.status === 'completed') || [];
            const totalSpent = completedTasks.reduce((sum, task) => sum + (task.budget || 0), 0);

            setStats({
              stat1: totalSpent,
              stat2: totalPosted || 0,
              stat3: completedTasks.length
            });
          }
        }
      }
    };

    loadUserData();
  }, [navigate]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  const handleGenerateToken = async () => {
    setIsGeneratingToken(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast({
          title: "Error",
          description: "You must be logged in to generate a token",
          variant: "destructive",
        });
        return;
      }

      const { data, error } = await supabase.functions.invoke('create-tradesafe-token', {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (error) throw error;

      if (data?.success) {
        setHasToken(true);
        toast({
          title: "Success",
          description: "Your payment wallet has been set up successfully!",
        });
      } else {
        throw new Error(data?.error || 'Failed to create token');
      }
    } catch (error) {
      console.error('Error generating token:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to set up payment wallet. Please ensure your profile has a phone number.",
        variant: "destructive",
      });
    } finally {
      setIsGeneratingToken(false);
    }
  };

  const mainMenuItems = [
    { icon: User, label: "My Profile", path: "/profile-page", description: "View and edit your profile" },
    { icon: Wallet, label: "Wallet & Payments", path: "/wallet", description: "Manage your funds" },
    { icon: Star, label: "Reviews", path: "/reviews", description: "Your ratings and feedback" },
    { icon: TrendingUp, label: "Analytics", path: "/analytics", description: "Performance insights" },
    { icon: DollarSign, label: "Transactions", path: "/transactions", description: "View payment history" },
  ];

  const activityItems = [
    { icon: Calendar, label: "Calendar", path: "/calendar", description: "Schedule and deadlines" },
    { icon: Heart, label: "Favorites", path: "/favorites", description: "Saved taskers and tasks" },
    { icon: Shield, label: "Disputes", path: "/disputes", description: "Manage disputes" },
  ];

  const settingsItems = [
    { icon: Bell, label: "Notifications", path: "/notifications-settings", description: "Manage your alerts" },
    { icon: Settings, label: "Account Settings", path: "/settings", description: "Update preferences" },
    { icon: FileText, label: "Documents", path: "/documents", description: "Your files and records" },
  ];

  const supportItems = [
    { icon: HelpCircle, label: "Help Center", path: "/help", description: "Get answers" },
  ];

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* Token Setup Alert */}
        {!hasToken && (
          <Alert className="mb-6 border-amber-500 bg-amber-50 dark:bg-amber-950/20">
            <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-500" />
            <AlertTitle className="text-amber-900 dark:text-amber-100">Wallet Setup Required</AlertTitle>
            <AlertDescription className="text-amber-800 dark:text-amber-200 space-y-3">
              <p>You need to set up your payment wallet to receive payments and manage transactions.</p>
              <Button 
                onClick={handleGenerateToken} 
                disabled={isGeneratingToken}
                size="sm"
                className="bg-amber-600 hover:bg-amber-700"
              >
                {isGeneratingToken && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isGeneratingToken ? "Setting up..." : "Set Up Wallet Now"}
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* User Profile Card */}
        <Card className="p-6 mb-6">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarImage src={avatarUrl} alt={userName} />
              <AvatarFallback className="text-lg">{userInitials}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-bold truncate">{userName || "User"}</h2>
              <p className="text-sm text-muted-foreground truncate">{userEmail}</p>
              <div className="flex items-center gap-2 mt-1">
                <Award className="h-4 w-4 text-primary" />
                <span className="text-xs font-medium capitalize">{userRole} Account</span>
              </div>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/profile-page">
                Edit
              </Link>
            </Button>
          </div>
          
          <Separator className="my-4" />
          
          {/* Role-based Stats */}
          <div className="flex items-center justify-around text-center">
            <div className="flex-1">
              <p className="text-2xl font-bold text-foreground">
                R{stats.stat1 >= 1000 ? `${(stats.stat1 / 1000).toFixed(1)}K` : stats.stat1.toLocaleString()}
              </p>
              <p className="text-xs text-muted-foreground">
                {userRole === 'tasker' ? 'Earned' : 'Spent'}
              </p>
            </div>
            
            <Separator orientation="vertical" className="h-12" />
            
            <div className="flex-1">
              <p className="text-2xl font-bold text-foreground">{stats.stat2}</p>
              <p className="text-xs text-muted-foreground">
                {userRole === 'tasker' ? 'Completed' : 'Tasks Posted'}
              </p>
            </div>
            
            <Separator orientation="vertical" className="h-12" />
            
            <div className="flex-1">
              <p className="text-2xl font-bold text-foreground">
                {userRole === 'tasker' ? `${stats.stat3.toFixed(1)}⭐` : stats.stat3}
              </p>
              <p className="text-xs text-muted-foreground">
                {userRole === 'tasker' ? 'Rating' : 'Completed'}
              </p>
            </div>
          </div>
        </Card>

        {/* Main Menu */}
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-muted-foreground mb-3 px-1">MAIN MENU</h3>
          <Card className="divide-y">
            {mainMenuItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className="flex items-center gap-4 p-4 hover:bg-accent/5 transition-colors"
              >
                <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                  <item.icon className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.description}</p>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0" />
              </Link>
            ))}
          </Card>
        </div>

        {/* Activity */}
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-muted-foreground mb-3 px-1">ACTIVITY</h3>
          <Card className="divide-y">
            {activityItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className="flex items-center gap-4 p-4 hover:bg-accent/5 transition-colors"
              >
                <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                  <item.icon className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.description}</p>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0" />
              </Link>
            ))}
          </Card>
        </div>

        {/* Settings */}
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-muted-foreground mb-3 px-1">SETTINGS</h3>
          <Card className="divide-y">
            {settingsItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className="flex items-center gap-4 p-4 hover:bg-accent/5 transition-colors"
              >
                <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                  <item.icon className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.description}</p>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0" />
              </Link>
            ))}
          </Card>
        </div>

        {/* Support */}
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-muted-foreground mb-3 px-1">SUPPORT</h3>
          <Card className="divide-y">
            {supportItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className="flex items-center gap-4 p-4 hover:bg-accent/5 transition-colors"
              >
                <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                  <item.icon className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.description}</p>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0" />
              </Link>
            ))}
          </Card>
        </div>

        {/* Logout */}
        <Card>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-4 p-4 hover:bg-destructive/5 transition-colors text-destructive"
          >
            <div className="h-10 w-10 rounded-xl bg-destructive/10 flex items-center justify-center">
              <LogOut className="h-5 w-5" />
            </div>
            <div className="flex-1 text-left">
              <p className="font-medium">Log Out</p>
              <p className="text-xs text-muted-foreground">Sign out of your account</p>
            </div>
            <ChevronRight className="h-5 w-5" />
          </button>
        </Card>
      </div>
      <BottomNav />
    </div>
  );
};

export default Profile;

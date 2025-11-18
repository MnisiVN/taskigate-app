import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { TierBadge } from "@/components/TierBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Star,
  CheckCircle2,
  TrendingUp,
  Settings,
  Shield,
  Award,
  DollarSign,
} from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";

interface ProfileData {
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  rating: number | null;
  total_reviews: number | null;
  kyc_status: string | null;
}

const ProfilePage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [stats, setStats] = useState({ completed: 0, earnings: 0, responseTime: 0 });

  useEffect(() => {
    loadProfileData();
  }, []);

  const loadProfileData = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate("/auth");
        return;
      }

      // Fetch profile data
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", session.user.id)
        .single();

      if (profileData) {
        setProfile(profileData);
      }

      // Fetch user roles
      const { data: roleData } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id);

      if (roleData && roleData.length > 0) {
        const roles = roleData.map(r => r.role);
        setUserRole(roles.includes('tasker') ? 'tasker' : 'client');

        // Fetch stats for taskers
        if (roles.includes('tasker')) {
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
            completed: completedTasks?.length || 0,
            earnings: totalEarnings,
            responseTime: 2.4 // Mock value - would need to calculate from messages
          });
        }
      }
    } catch (error) {
      console.error("Error loading profile:", error);
    } finally {
      setLoading(false);
    }
  };

  const initials = profile?.first_name && profile?.last_name
    ? `${profile.first_name[0]}${profile.last_name[0]}`.toUpperCase()
    : "U";

  const fullName = profile?.first_name && profile?.last_name
    ? `${profile.first_name} ${profile.last_name}`
    : "User";

  const isTasker = userRole === 'tasker';
  const isVerified = profile?.kyc_status === 'verified';

  if (loading) {
    return (
      <div className="min-h-screen bg-background pb-20">
        <Header />
        <div className="w-full px-4 py-6">
          <Card className="p-6 mb-6">
            <div className="flex items-start gap-4 mb-6">
              <Skeleton className="h-20 w-20 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-40" />
              </div>
            </div>
          </Card>
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <Header />
      
      <div className="w-full px-4 py-6">
        {/* Profile Header */}
        <Card className="p-6 mb-6">
          <div className="flex items-start gap-4 mb-6">
            <Avatar className="h-20 w-20">
              <AvatarImage src={profile?.avatar_url || ""} />
              <AvatarFallback className="bg-gradient-primary text-primary-foreground text-2xl font-bold">
                {initials}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <h1 className="text-2xl font-bold">{fullName}</h1>
                {isVerified && (
                  <Badge variant="outline" className="gap-1">
                    <Shield className="h-3 w-3" />
                    Verified
                  </Badge>
                )}
              </div>
              
              {isTasker && (
                <div className="mb-3">
                  <TierBadge tier="leopard" size="lg" />
                </div>
              )}

              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-1">
                  <Star className="h-4 w-4 fill-warning text-warning" />
                  <span className="font-semibold">{profile?.rating?.toFixed(1) || "0.0"}</span>
                  <span className="text-muted-foreground">({profile?.total_reviews || 0} reviews)</span>
                </div>
                {isTasker && (
                  <div className="flex items-center gap-1 text-success">
                    <CheckCircle2 className="h-4 w-4" />
                    <span className="font-semibold">98%</span>
                    <span className="text-muted-foreground">completion</span>
                  </div>
                )}
              </div>
            </div>

            <Button variant="outline" size="icon" onClick={() => navigate("/settings")}>
              <Settings className="h-5 w-5" />
            </Button>
          </div>

          {profile?.bio && (
            <p className="text-muted-foreground mb-4">{profile.bio}</p>
          )}
        </Card>

        {/* Tasker Stats */}
        {isTasker && (
          <>
            <Card className="p-6 mb-6">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-primary" />
                Performance Stats
              </h2>

              <div className="grid grid-cols-2 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">{stats.completed}</div>
                  <div className="text-xs text-muted-foreground">Tasks Completed</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">
                    R{stats.earnings >= 1000 ? `${(stats.earnings / 1000).toFixed(1)}k` : stats.earnings}
                  </div>
                  <div className="text-xs text-muted-foreground">Total Earnings</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">15%</div>
                  <div className="text-xs text-muted-foreground">Current Fee</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">{stats.responseTime}h</div>
                  <div className="text-xs text-muted-foreground">Avg Response</div>
                </div>
              </div>
            </Card>

            <Card className="p-6 mb-6">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Award className="h-5 w-5 text-accent" />
                Tier Progress - Leopard
              </h2>

              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-muted-foreground">Next tier: Elephant</span>
                    <span className="font-semibold">R{stats.earnings >= 1000 ? `${(stats.earnings / 1000).toFixed(1)}k` : stats.earnings} / R30k</span>
                  </div>
                  <div className="h-3 bg-secondary rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-primary rounded-full transition-all"
                      style={{ width: `${Math.min((stats.earnings / 30000) * 100, 100)}%` }}
                    />
                  </div>
                  {stats.earnings >= 30000 && (
                    <p className="text-xs text-success mt-2 flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      You've exceeded the earnings threshold! Keep up the quality to upgrade.
                    </p>
                  )}
                </div>

                <div className="bg-secondary/50 rounded-lg p-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Completion Rate</span>
                    <span className="font-semibold text-success">98% ✓</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Average Rating</span>
                    <span className="font-semibold text-success">{profile?.rating?.toFixed(1) || "0.0"}★ ✓</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Active Strikes</span>
                    <span className="font-semibold text-success">0 ✓</span>
                  </div>
                </div>

                <div className="bg-accent/10 border border-accent/20 rounded-lg p-4">
                  <p className="text-sm flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-accent" />
                    <span className="font-semibold">Upgrade to Elephant tier</span>
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Lower your fee to 12.5% and get priority in search results
                  </p>
                </div>
              </div>
            </Card>
          </>
        )}

        {/* Certifications */}
        {isVerified && (
          <Card className="p-6 mb-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" />
              Verification Status
            </h2>

            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 bg-secondary/50 rounded-lg">
                <CheckCircle2 className="h-5 w-5 text-success shrink-0" />
                <div className="flex-1">
                  <p className="font-semibold text-sm">ID Verified</p>
                  <p className="text-xs text-muted-foreground">Identity confirmed</p>
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* Recent Reviews */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-4">Recent Reviews</h2>

          {profile?.total_reviews && profile.total_reviews > 0 ? (
            <p className="text-sm text-muted-foreground">
              View all reviews in the Reviews section
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">No reviews yet</p>
          )}
        </Card>
      </div>

      <BottomNav />
    </div>
  );
};

export default ProfilePage;

import { useState } from "react";
import { motion } from "framer-motion";
import { 
  Gift, Users, Copy, Share2, CheckCircle, Clock, 
  Sparkles, TrendingUp, Award, MessageCircle
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useReferrals } from "@/hooks/useReferrals";
import { formatName } from "@/lib/utils";
import { format } from "date-fns";
import { ResponsiveShell } from "@/components/layout/ResponsiveShell";

const Referrals = () => {
  const { referralCode, referrals, stats, isLoading, getShareUrl } = useReferrals();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    const url = getShareUrl();
    if (!url) return;
    
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast({ title: "Link copied!", description: "Share it with your friends" });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: "Failed to copy", variant: "destructive" });
    }
  };

  const handleShare = async () => {
    const url = getShareUrl();
    if (!url) return;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Join Taskigate!",
          text: "Join Taskigate and get things done! Use my referral link to sign up.",
          url: url,
        });
      } catch {
        // User cancelled share
      }
    } else {
      handleCopyLink();
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'signed_up':
        return <Badge variant="secondary" className="bg-blue-500/10 text-blue-600"><Clock className="h-3 w-3 mr-1" />Signed Up</Badge>;
      case 'completed':
        return <Badge variant="secondary" className="bg-green-500/10 text-green-600"><CheckCircle className="h-3 w-3 mr-1" />Completed</Badge>;
      case 'rewarded':
        return <Badge variant="secondary" className="bg-amber-500/10 text-amber-600"><Award className="h-3 w-3 mr-1" />Rewarded</Badge>;
      default:
        return <Badge variant="secondary"><Clock className="h-3 w-3 mr-1" />Pending</Badge>;
    }
  };

  return (
    <ResponsiveShell>
      <div className="min-h-screen bg-background pb-24">
        <div className="px-4 py-6 space-y-6 max-w-2xl mx-auto">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center space-y-2"
          >
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 mb-2">
              <Gift className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-2xl font-bold">Invite Friends & Earn</h1>
            <p className="text-muted-foreground">
              Share your unique link and earn rewards when friends join
            </p>
          </motion.div>

          {/* Stats Cards */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="grid grid-cols-3 gap-3"
          >
            <Card className="bg-card border-border/50">
              <CardContent className="p-4 text-center">
                {isLoading ? (
                  <Skeleton className="h-8 w-12 mx-auto mb-1" />
                ) : (
                  <p className="text-2xl font-bold text-primary">{stats?.total || 0}</p>
                )}
                <p className="text-xs text-muted-foreground">Total Invites</p>
              </CardContent>
            </Card>
            <Card className="bg-card border-border/50">
              <CardContent className="p-4 text-center">
                {isLoading ? (
                  <Skeleton className="h-8 w-12 mx-auto mb-1" />
                ) : (
                  <p className="text-2xl font-bold text-green-600">{stats?.completed || 0}</p>
                )}
                <p className="text-xs text-muted-foreground">Completed</p>
              </CardContent>
            </Card>
            <Card className="bg-card border-border/50">
              <CardContent className="p-4 text-center">
                {isLoading ? (
                  <Skeleton className="h-8 w-12 mx-auto mb-1" />
                ) : (
                  <p className="text-2xl font-bold text-amber-600">R{stats?.totalRewards || 0}</p>
                )}
                <p className="text-xs text-muted-foreground">Earned</p>
              </CardContent>
            </Card>
          </motion.div>

          {/* Referral Code Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="bg-gradient-to-br from-primary/10 via-primary/5 to-background border-primary/20">
              <CardContent className="p-6 space-y-4">
                <div className="text-center space-y-2">
                  <p className="text-sm text-muted-foreground">Your Referral Code</p>
                  {isLoading ? (
                    <Skeleton className="h-10 w-32 mx-auto" />
                  ) : (
                    <p className="text-3xl font-mono font-bold tracking-wider text-primary">
                      {referralCode || '---'}
                    </p>
                  )}
                </div>

                <div className="flex gap-3">
                  <Button 
                    onClick={handleCopyLink}
                    variant="outline"
                    className="flex-1 rounded-full"
                    disabled={!referralCode}
                  >
                    {copied ? (
                      <CheckCircle className="h-4 w-4 mr-2 text-green-600" />
                    ) : (
                      <Copy className="h-4 w-4 mr-2" />
                    )}
                    {copied ? "Copied!" : "Copy Link"}
                  </Button>
                  <Button 
                    onClick={handleShare}
                    className="flex-1 rounded-full"
                    disabled={!referralCode}
                  >
                    <Share2 className="h-4 w-4 mr-2" />
                    Share
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* How It Works */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card className="bg-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  How It Works
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm">
                    1
                  </div>
                  <div>
                    <p className="font-medium">Share Your Link</p>
                    <p className="text-sm text-muted-foreground">Send your unique referral link to friends</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm">
                    2
                  </div>
                  <div>
                    <p className="font-medium">Friend Signs Up</p>
                    <p className="text-sm text-muted-foreground">They create an account using your link</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm">
                    3
                  </div>
                  <div>
                    <p className="font-medium">Complete a Task</p>
                    <p className="text-sm text-muted-foreground">When they complete their first task, you both earn rewards!</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Referral History */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <Card className="bg-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  Your Referrals
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="flex items-center gap-3">
                        <Skeleton className="h-10 w-10 rounded-full" />
                        <div className="flex-1">
                          <Skeleton className="h-4 w-24 mb-1" />
                          <Skeleton className="h-3 w-16" />
                        </div>
                        <Skeleton className="h-6 w-20" />
                      </div>
                    ))}
                  </div>
                ) : referrals.length === 0 ? (
                  <div className="text-center py-8">
                    <Users className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
                    <p className="text-muted-foreground">No referrals yet</p>
                    <p className="text-sm text-muted-foreground/70">Share your link to start earning</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {referrals.map((referral) => (
                      <div 
                        key={referral.id}
                        className="flex items-center gap-3 p-3 rounded-xl bg-muted/30"
                      >
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={referral.referred_profile?.avatar_url || ''} />
                          <AvatarFallback className="bg-primary/10 text-primary">
                            {referral.referred_profile?.first_name?.[0] || 'U'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">
                            {referral.referred_profile 
                              ? formatName(referral.referred_profile.first_name, referral.referred_profile.last_name)
                              : 'User'}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(referral.created_at), 'MMM d, yyyy')}
                          </p>
                        </div>
                        {getStatusBadge(referral.status)}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Rewards Info */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <Card className="bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-background border-amber-500/20">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-12 h-12 rounded-full bg-amber-500/20 flex items-center justify-center">
                    <TrendingUp className="h-6 w-6 text-amber-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1">Earn More Rewards</h3>
                    <p className="text-sm text-muted-foreground">
                      For each friend who completes their first task, you'll earn R50 in wallet credits. 
                      There's no limit to how many friends you can refer!
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </ResponsiveShell>
  );
};

export default Referrals;

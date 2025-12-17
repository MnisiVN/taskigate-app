import { useState } from "react";
import { motion } from "framer-motion";
import { 
  Gift, Users, Copy, Share2, CheckCircle, Clock, 
  Sparkles, TrendingUp, Award, Mail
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
          text: "Join Taskigate and get things done! Use my referral link to sign up and we both earn R50!",
          url: url,
        });
      } catch {
        // User cancelled share
      }
    } else {
      handleCopyLink();
    }
  };

  const handleWhatsAppShare = () => {
    const url = getShareUrl();
    if (!url) return;
    const text = encodeURIComponent(`Hey! Join Taskigate and we both earn R50! 🎁 Sign up using my link: ${url}`);
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const handleEmailShare = () => {
    const url = getShareUrl();
    if (!url) return;
    const subject = encodeURIComponent("Join Taskigate & Earn R50!");
    const body = encodeURIComponent(`Hey!\n\nI've been using Taskigate to get things done and thought you'd love it too!\n\nSign up using my referral link and we'll both get R50 in wallet credits when you complete your first task.\n\n${url}\n\nSee you there!`);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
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

                <div className="space-y-3">
                  {/* Primary Share Buttons */}
                  <div className="grid grid-cols-2 gap-3">
                    <Button 
                      onClick={handleCopyLink}
                      variant="outline"
                      className="rounded-full"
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
                      className="rounded-full"
                      disabled={!referralCode}
                    >
                      <Share2 className="h-4 w-4 mr-2" />
                      Share
                    </Button>
                  </div>

                  {/* Quick Share Options */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">Quick share:</span>
                    <div className="flex gap-2">
                      <Button
                        onClick={handleWhatsAppShare}
                        variant="outline"
                        size="icon"
                        className="h-9 w-9 rounded-full bg-green-500/10 border-green-500/30 hover:bg-green-500/20"
                        disabled={!referralCode}
                      >
                        <svg viewBox="0 0 24 24" className="h-4 w-4 text-green-600 fill-current">
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                        </svg>
                      </Button>
                      <Button
                        onClick={handleEmailShare}
                        variant="outline"
                        size="icon"
                        className="h-9 w-9 rounded-full bg-blue-500/10 border-blue-500/30 hover:bg-blue-500/20"
                        disabled={!referralCode}
                      >
                        <Mail className="h-4 w-4 text-blue-600" />
                      </Button>
                    </div>
                  </div>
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

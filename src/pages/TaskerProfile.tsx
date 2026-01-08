import { useParams, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useTaskerDetails } from "@/hooks/useTaskerDetails";
import { useAuth } from "@/contexts/AuthContext";
import { useActiveStrikeCount } from "@/hooks/useStrikes";
import { useSuspensionStatus } from "@/hooks/useSuspensionStatus";
import { useFavoriteTaskersList } from "@/hooks/useFavoriteTaskersList";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { InviteToBidModal } from "@/components/InviteToBidModal";
import { ArrowLeft, MapPin, Star, BadgeCheck, MessageCircle, Loader2, AlertCircle, Briefcase, Clock, Users, TrendingUp, Award, Calendar, AlertTriangle, Ban, Heart, Mail } from "lucide-react";
import { format } from "date-fns";
import { getCategoryIcon } from "@/lib/iconMapping";
export default function TaskerProfile() {
  const {
    taskerId
  } = useParams();
  const navigate = useNavigate();
  const {
    user,
    profile
  } = useAuth();
  const {
    data: tasker,
    isLoading,
    error
  } = useTaskerDetails(taskerId);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const {
    data: activeStrikeCount
  } = useActiveStrikeCount(taskerId);
  const {
    data: suspensionStatus
  } = useSuspensionStatus(taskerId);
  const { isFavorite, toggleFavorite, isPending: isFavoritePending } = useFavoriteTaskersList();
  const isClient = profile?.role === 'client';
  const taskerName = tasker ? `${tasker.first_name || ''} ${tasker.last_name || ''}`.trim() || 'Tasker' : 'Tasker';
  const hasActiveStrikes = (activeStrikeCount ?? 0) > 0;
  const isSuspended = suspensionStatus?.isSuspended;
  const isLiked = taskerId ? isFavorite(taskerId) : false;

  // Group skills by category
  const skillsByCategory = tasker?.skills.reduce((acc, skill) => {
    const categoryName = skill.subcategory.category.name;
    if (!acc[categoryName]) {
      acc[categoryName] = {
        icon: skill.subcategory.category.icon,
        skills: []
      };
    }
    acc[categoryName].skills.push(skill);
    return acc;
  }, {} as Record<string, {
    icon: string;
    skills: typeof tasker.skills;
  }>) || {};
  const renderStars = (rating: number) => <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map(star => <Star key={star} className={`h-4 w-4 ${star <= rating ? "fill-warning text-warning" : "text-muted-foreground/30"}`} />)}
    </div>;
  if (isLoading) {
    return <div className="min-h-screen bg-background pb-20">
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border">
          <div className="flex items-center gap-3 p-4">
            <Skeleton className="h-10 w-10 rounded-full" />
            <Skeleton className="h-6 w-32" />
          </div>
        </div>
        <div className="max-w-3xl mx-auto p-4 space-y-6">
          <Card><CardContent className="pt-6"><Skeleton className="h-40 w-full" /></CardContent></Card>
          <Card><CardContent className="pt-6"><Skeleton className="h-24 w-full" /></CardContent></Card>
          <Card><CardContent className="pt-6"><Skeleton className="h-32 w-full" /></CardContent></Card>
        </div>
      </div>;
  }
  if (error || !tasker) {
    return <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full rounded-xl">
          <CardContent className="flex flex-col items-center gap-4 pt-6">
            <AlertCircle className="h-12 w-12 text-muted-foreground" />
            <div className="text-center">
              <h2 className="text-lg font-semibold mb-2">Profile not found</h2>
              <p className="text-sm text-muted-foreground mb-4">
                This tasker profile could not be found.
              </p>
              <Button onClick={() => navigate(-1)}>Go Back</Button>
            </div>
          </CardContent>
        </Card>
      </div>;
  }
  return <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => {
            if (window.history.length > 1) {
              navigate(-1);
            } else {
              navigate('/discover');
            }
          }} className="rounded-full">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-lg font-semibold">Tasker Profile</h1>
          </div>
{isClient && <Button size="icon" variant="ghost" className="rounded-full" onClick={() => setShowInviteModal(true)}>
              <Mail className="h-5 w-5" />
            </Button>}
        </div>
      </div>

      <div className="max-w-3xl mx-auto p-4 space-y-3">
        {/* Profile Header */}
        <Card className="rounded-xl overflow-hidden relative">
          <CardContent className="pt-4 pb-4">
            {/* Favorite Button - Top Right */}
            {isClient && taskerId && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => toggleFavorite(taskerId)}
                disabled={isFavoritePending}
                className="absolute top-3 right-3 shrink-0 h-9 w-9 rounded-full"
              >
                <Heart 
                  className={`h-5 w-5 transition-colors ${
                    isLiked 
                      ? "fill-rose-500 text-rose-500" 
                      : "text-muted-foreground hover:text-rose-500"
                  }`} 
                />
              </Button>
            )}

            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-3">
              <Avatar className="h-16 w-16 border-2 border-border shrink-0">
                <AvatarImage src={tasker.avatar_url || undefined} />
                <AvatarFallback className="text-lg bg-primary/10 text-primary">
                  {tasker.first_name?.charAt(0)}{tasker.last_name?.charAt(0)}
                </AvatarFallback>
              </Avatar>
              
              <div className="flex-1 text-center sm:text-left">
                <div className="flex items-center justify-center sm:justify-start gap-2 mb-0.5">
                  <h2 className="text-xl font-bold">{taskerName}</h2>
                  {tasker.kyc_status === 'verified' && <BadgeCheck className="h-5 w-5 text-primary" />}
                </div>
                
                {tasker.location && <div className="flex items-center justify-center sm:justify-start gap-1 text-muted-foreground text-sm mb-1">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>{tasker.location}</span>
                  </div>}
                
                <div className="flex items-center justify-center sm:justify-start gap-2">
                  <div className="flex items-center gap-1">
                    <Star className="h-4 w-4 fill-warning text-warning" />
                    <span className="font-semibold">{tasker.stats.averageRating.toFixed(1)}</span>
                  </div>
                  <span className="text-sm text-muted-foreground">
                    ({tasker.stats.totalReviews} reviews)
                  </span>
                </div>

                {tasker.user_type && <Badge variant="secondary" className="mt-2 text-xs">
                    {tasker.user_type}
                  </Badge>}
              </div>
            </div>

            {/* Quick Actions */}
            
          </CardContent>
        </Card>

        {/* Suspension Banner */}
        {isSuspended && <Card className="rounded-xl border-destructive/50 bg-destructive/10">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-destructive/20 flex items-center justify-center shrink-0">
                  <Ban className="h-5 w-5 text-destructive" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-destructive">Account Suspended</p>
                  <p className="text-sm text-muted-foreground">
                    This tasker is currently suspended and cannot accept new tasks.
                    {suspensionStatus?.daysRemaining && ` (${suspensionStatus.daysRemaining} days remaining)`}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>}

        {/* Strike Warning */}
        {hasActiveStrikes && !isSuspended && <Card className="rounded-xl border-warning/30 bg-warning/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-warning/10 flex items-center justify-center shrink-0">
                  <AlertTriangle className="h-5 w-5 text-warning" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-warning-foreground">
                    Account Notice
                  </p>
                  <p className="text-sm text-muted-foreground">
                    This tasker has {activeStrikeCount} active strike{activeStrikeCount !== 1 ? 's' : ''} on their account.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Card className="rounded-xl">
            <CardContent className="p-4 text-center">
              <Briefcase className="h-5 w-5 mx-auto mb-1 text-primary" />
              <p className="text-2xl font-bold">{tasker.stats.completedTasks}</p>
              <p className="text-xs text-muted-foreground">Jobs Done</p>
            </CardContent>
          </Card>
          <Card className="rounded-xl">
            <CardContent className="p-4 text-center">
              <Star className="h-5 w-5 mx-auto mb-1 text-warning" />
              <p className="text-2xl font-bold">{tasker.stats.averageRating.toFixed(1)}</p>
              <p className="text-xs text-muted-foreground">Avg Rating</p>
            </CardContent>
          </Card>
          <Card className="rounded-xl">
            <CardContent className="p-4 text-center">
              <Users className="h-5 w-5 mx-auto mb-1 text-green-500" />
              <p className="text-2xl font-bold">{tasker.stats.repeatClients}</p>
              <p className="text-xs text-muted-foreground">Repeat Clients</p>
            </CardContent>
          </Card>
          <Card className="rounded-xl">
            <CardContent className="p-4 text-center">
              <TrendingUp className="h-5 w-5 mx-auto mb-1 text-blue-500" />
              <p className="text-2xl font-bold">{tasker.stats.responseRate}%</p>
              <p className="text-xs text-muted-foreground">Response Rate</p>
            </CardContent>
          </Card>
        </div>

        {/* Bio */}
        {tasker.bio && <Card className="rounded-xl">
            <CardContent className="pt-6">
              <h3 className="font-semibold text-lg mb-3">About</h3>
              <p className="text-muted-foreground whitespace-pre-wrap leading-relaxed">
                {tasker.bio}
              </p>
            </CardContent>
          </Card>}

        {/* Skills & Categories */}
        {Object.keys(skillsByCategory).length > 0 && <Card className="rounded-xl">
            <CardContent className="pt-6">
              <h3 className="font-semibold text-lg mb-4">Skills & Expertise</h3>
              <div className="space-y-4">
                {Object.entries(skillsByCategory).map(([categoryName, data]) => {
              const IconComponent = getCategoryIcon(data.icon);
              return <div key={categoryName}>
                    <div className="flex items-center gap-2 mb-2">
                        <IconComponent className="h-4 w-4 text-primary" />
                        <span className="font-medium text-sm">{categoryName}</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {data.skills.map(skill => <Badge key={skill.id} variant="secondary" className="text-xs">
                            {skill.subcategory.name}
                            {skill.experience_years && skill.experience_years > 0 && <span className="ml-1 text-muted-foreground">
                                • {skill.experience_years}y
                              </span>}
                          </Badge>)}
                      </div>
                    </div>;
            })}
              </div>
            </CardContent>
          </Card>}

        {/* Service Areas */}
        {tasker.serviceAreas.length > 0 && <Card className="rounded-xl">
            <CardContent className="pt-6">
              <h3 className="font-semibold text-lg mb-4">Services & Rates</h3>
              <div className="space-y-3">
                {tasker.serviceAreas.slice(0, 6).map(area => <div key={area.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <div>
                      <p className="font-medium text-sm">{area.subcategory.name}</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {area.location}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-primary">
                        {area.currency} {area.rate.toLocaleString()}
                      </p>
                      <p className="text-xs text-muted-foreground capitalize">
                        {area.pricing_type.replace('_', ' ')}
                      </p>
                    </div>
                  </div>)}
              </div>
            </CardContent>
          </Card>}

        {/* Portfolio */}
        {tasker.portfolio.length > 0 && <Card className="rounded-xl">
            <CardContent className="pt-6">
              <h3 className="font-semibold text-lg mb-4">Portfolio</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {tasker.portfolio.map(item => <div key={item.id} className="aspect-square rounded-lg overflow-hidden bg-muted">
                    <img src={item.image_url} alt={item.title || 'Portfolio item'} className="w-full h-full object-cover" />
                  </div>)}
              </div>
            </CardContent>
          </Card>}

        {/* Reviews */}
        <Card className="rounded-xl">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-lg">Reviews</h3>
              <Badge variant="secondary">
                {tasker.stats.totalReviews} total
              </Badge>
            </div>
            
            {tasker.reviews.length === 0 ? <div className="text-center py-8 text-muted-foreground">
                <Award className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>No reviews yet</p>
              </div> : <div className="space-y-4">
                {tasker.reviews.map(review => <div key={review.id} className="border-b border-border last:border-0 pb-4 last:pb-0">
                    <div className="flex items-start gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={review.rater?.avatar_url || undefined} />
                        <AvatarFallback className="bg-primary/10 text-primary text-sm">
                          {review.rater?.first_name?.charAt(0)}
                          {review.rater?.last_name?.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <div>
                            <p className="font-medium text-sm">
                              {review.rater?.first_name} {review.rater?.last_name?.charAt(0)}.
                            </p>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <Calendar className="h-3 w-3" />
                              {format(new Date(review.created_at), 'MMM d, yyyy')}
                            </div>
                          </div>
                          {renderStars(review.rating)}
                        </div>
                        {review.task_title && <p className="text-xs text-muted-foreground mb-1">
                            Task: {review.task_title}
                          </p>}
                        {review.comment && <p className="text-sm text-muted-foreground mt-2">
                            {review.comment}
                          </p>}
                      </div>
                    </div>
                  </div>)}
              </div>}
          </CardContent>
        </Card>

        {/* Member Since */}
        <Card className="rounded-xl">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Member since</span>
              <span className="font-medium">
                {format(new Date(tasker.created_at), 'MMMM yyyy')}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Invite Modal */}
      <InviteToBidModal open={showInviteModal} onOpenChange={setShowInviteModal} taskerId={taskerId!} taskerName={taskerName} />
    </div>;
}
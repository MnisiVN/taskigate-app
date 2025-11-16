import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { 
  ArrowLeft, MapPin, Star, BadgeCheck, 
  MessageCircle, Loader2, AlertCircle 
} from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";

type Profile = Tables<'profiles'>;

export default function TaskerProfile() {
  const { taskerId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [tasker, setTasker] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTasker = async () => {
      if (!taskerId) return;
      
      try {
        setLoading(true);
        
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', taskerId)
          .single();
        
        if (error) throw error;
        setTasker(data);
        
      } catch (error) {
        console.error('Error fetching tasker:', error);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to load tasker profile',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchTasker();
  }, [taskerId, toast]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!tasker) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="flex flex-col items-center gap-4 pt-6">
            <AlertCircle className="h-12 w-12 text-muted-foreground" />
            <div className="text-center">
              <h2 className="text-lg font-semibold mb-2">Profile not found</h2>
              <p className="text-sm text-muted-foreground mb-4">
                This tasker profile could not be found.
              </p>
              <Button onClick={() => navigate('/explore')}>
                Browse Taskers
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="flex items-center gap-3 p-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="rounded-full"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-semibold">Tasker Profile</h1>
        </div>
      </div>

      <div className="max-w-3xl mx-auto p-4 space-y-6">
        {/* Profile Header */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center gap-4">
              <Avatar className="h-24 w-24 border-4 border-border">
                <AvatarImage src={tasker.avatar_url || undefined} />
                <AvatarFallback className="text-2xl">
                  {tasker.first_name?.charAt(0)}{tasker.last_name?.charAt(0)}
                </AvatarFallback>
              </Avatar>
              
              <div>
                <div className="flex items-center justify-center gap-2 mb-1">
                  <h2 className="text-2xl font-bold">
                    {tasker.first_name} {tasker.last_name}
                  </h2>
                  {tasker.kyc_status === 'verified' && (
                    <BadgeCheck className="h-6 w-6 text-primary" />
                  )}
                </div>
                
                {tasker.location && (
                  <div className="flex items-center justify-center gap-1 text-muted-foreground mb-3">
                    <MapPin className="h-4 w-4" />
                    <span>{tasker.location}</span>
                  </div>
                )}
                
                <div className="flex items-center justify-center gap-1 mb-4">
                  <Star className="h-5 w-5 fill-warning text-warning" />
                  <span className="text-xl font-semibold">{tasker.rating || 0}</span>
                  <span className="text-muted-foreground">
                    ({tasker.total_reviews || 0} reviews)
                  </span>
                </div>
                
                <Button className="w-full sm:w-auto">
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Message Tasker
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Bio */}
        {tasker.bio && (
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold text-lg mb-3">About</h3>
              <p className="text-muted-foreground whitespace-pre-wrap">{tasker.bio}</p>
            </CardContent>
          </Card>
        )}

        {/* Verification Status */}
        <Card>
          <CardContent className="pt-6">
            <h3 className="font-semibold text-lg mb-3">Verification</h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">KYC Status</span>
                <Badge variant={tasker.kyc_status === 'verified' ? 'default' : 'secondary'}>
                  {tasker.kyc_status || 'unverified'}
                </Badge>
              </div>
              {tasker.user_type && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">User Type</span>
                  <span className="font-medium">{tasker.user_type}</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Stats */}
        <Card>
          <CardContent className="pt-6">
            <h3 className="font-semibold text-lg mb-3">Statistics</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-4 bg-muted rounded-lg">
                <p className="text-2xl font-bold text-primary">{tasker.total_reviews || 0}</p>
                <p className="text-sm text-muted-foreground">Total Reviews</p>
              </div>
              <div className="text-center p-4 bg-muted rounded-lg">
                <p className="text-2xl font-bold text-primary">{tasker.rating || 0}</p>
                <p className="text-sm text-muted-foreground">Average Rating</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Reviews Section */}
        <Card>
          <CardContent className="pt-6">
            <h3 className="font-semibold text-lg mb-3">Reviews</h3>
            <div className="text-center py-8 text-muted-foreground">
              <p>Reviews will be displayed here once available</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

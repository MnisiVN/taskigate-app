import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { User, Phone, MapPin, Briefcase, Camera, ArrowLeft, Wrench, MapPinned, Images, Clock, Award, CheckCircle2, Circle, AlertCircle, AlertTriangle, Loader2, ChevronRight } from "lucide-react";
import SkillsSection from "@/components/profile/SkillsSection";
import ServiceAreasSection from "@/components/profile/ServiceAreasSection";
import PortfolioSection from "@/components/profile/PortfolioSection";
import AvailabilitySection from "@/components/profile/AvailabilitySection";
import StrikesSection from "@/components/profile/StrikesSection";
import { useProfileCompletion } from "@/hooks/useProfileCompletion";
import { ResponsiveShell } from "@/components/layout/ResponsiveShell";
import { ProfilePageSkeleton } from "@/components/skeletons/ProfileSkeleton";

interface ProfileData {
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  location: string | null;
  user_type: string | null;
  role: string | null;
  bio: string | null;
  avatar_url: string | null;
}

type TabValue = 'profile' | 'skills' | 'areas' | 'portfolio' | 'availability' | 'strikes';

const ProfilePage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabValue>('profile');
  const [profile, setProfile] = useState<ProfileData>({
    first_name: "",
    last_name: "",
    phone: "",
    location: "",
    user_type: "",
    role: "",
    bio: "",
    avatar_url: ""
  });

  const isTasker = profile.role === 'tasker';

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate("/auth");
        return;
      }
      setUserId(session.user.id);
      const { data: profileData, error: fetchError } = await supabase
        .from("profiles")
        .select("first_name, last_name, phone, location, user_type, role, bio, avatar_url")
        .eq("user_id", session.user.id)
        .single();
      if (fetchError) throw fetchError;
      if (profileData) {
        setProfile({
          first_name: profileData.first_name,
          last_name: profileData.last_name,
          phone: profileData.phone,
          location: profileData.location,
          user_type: profileData.user_type,
          role: profileData.role,
          bio: profileData.bio,
          avatar_url: profileData.avatar_url
        });
      }
    } catch (err) {
      console.error("Error loading profile:", err);
      setError("Failed to load profile. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("No session");
      const fileExt = file.name.split(".").pop();
      const filePath = `${session.user.id}/avatar.${fileExt}`;
      const { error: uploadError } = await supabase.storage
        .from("task-attachments")
        .upload(filePath, file, { upsert: true });
      if (uploadError) throw uploadError;
      const { data: { publicUrl } } = supabase.storage.from("task-attachments").getPublicUrl(filePath);
      setProfile({ ...profile, avatar_url: publicUrl });
      toast({ title: "Success", description: "Profile picture uploaded successfully" });
    } catch (error) {
      console.error("Error uploading avatar:", error);
      toast({ title: "Error", description: "Failed to upload profile picture", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("No session");
      const { error } = await supabase
        .from("profiles")
        .update({
          first_name: profile.first_name,
          last_name: profile.last_name,
          phone: profile.phone,
          location: profile.location,
          bio: profile.bio,
          avatar_url: profile.avatar_url
        })
        .eq("user_id", session.user.id);
      if (error) throw error;
      toast({ title: "Success", description: "Profile updated successfully" });
    } catch (error) {
      console.error("Error updating profile:", error);
      toast({ title: "Error", description: "Failed to update profile", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const bioLength = profile.bio?.length || 0;
  const maxBioLength = 500;

  const tabs: { value: TabValue; icon: typeof User; label: string }[] = [
    { value: 'profile', icon: User, label: 'Profile' },
    { value: 'skills', icon: Wrench, label: 'Skills' },
    { value: 'areas', icon: MapPinned, label: 'Areas' },
    { value: 'portfolio', icon: Images, label: 'Portfolio' },
    { value: 'availability', icon: Clock, label: 'Hours' },
    { value: 'strikes', icon: AlertTriangle, label: 'Strikes' },
  ];

  if (loading) {
    return (
      <ResponsiveShell hideBottomNav>
        <ProfilePageSkeleton />
      </ResponsiveShell>
    );
  }

  if (error) {
    return (
      <ResponsiveShell hideBottomNav>
        <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 px-4">
          <p className="text-muted-foreground text-center">{error}</p>
          <Button onClick={loadProfile}>Try Again</Button>
          <Button variant="ghost" onClick={() => navigate('/profile')}>Go Back</Button>
        </div>
      </ResponsiveShell>
    );
  }

  return (
    <ResponsiveShell hideBottomNav>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="min-h-screen bg-background pb-6"
      >
        {/* Mobile Header */}
        <div className="bg-background border-b sticky top-0 z-10 lg:hidden">
          <div className="max-w-2xl mx-auto px-4 py-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(-1)}
              className="gap-2 hover:bg-transparent p-0"
            >
              <ArrowLeft className="h-5 w-5" />
              <span className="text-base">Profile</span>
            </Button>
          </div>
        </div>

        {/* Desktop Header */}
        <div className="hidden lg:block border-b border-border bg-card px-6 py-4">
          <h1 className="text-2xl font-bold text-foreground">My Profile</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage your personal information and preferences</p>
        </div>

        <div className="max-w-4xl mx-auto px-4 lg:px-6 pt-3 pb-6 space-y-4">
          {/* Compact Profile Header Card */}
          <Card className="p-3 sm:p-4">
            <div className="flex items-center gap-4">
              {/* Clickable Avatar for Upload */}
              <div className="relative">
                <label htmlFor="avatar-upload" className="cursor-pointer group">
                  <Avatar className="h-16 w-16 border-2 border-border group-hover:border-primary transition-colors">
                    <AvatarImage src={profile.avatar_url || undefined} />
                    <AvatarFallback className="text-lg">
                      {profile.first_name?.[0] || ''}
                      {profile.last_name?.[0] || ''}
                    </AvatarFallback>
                  </Avatar>
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                    {uploading ? (
                      <Loader2 className="h-5 w-5 text-white animate-spin" />
                    ) : (
                      <Camera className="h-5 w-5 text-white" />
                    )}
                  </div>
                </label>
                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                  disabled={uploading}
                />
              </div>

              {/* Name & Role Info */}
              <div className="flex-1 min-w-0">
                <h2 className="text-lg font-bold truncate">
                  {profile.first_name || profile.last_name
                    ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim()
                    : 'Your Name'}
                </h2>
                <div className="flex items-center gap-2 mt-0.5">
                  <Award className="h-4 w-4 text-primary" />
                  <span className="text-xs font-medium capitalize text-muted-foreground">
                    {profile.role || 'User'} Account
                  </span>
                </div>
              </div>
            </div>

            {/* Tabs Row (for Taskers) */}
            {isTasker && (
              <>
                <Separator className="my-2" />
                <div className="flex items-center w-full">
                  {tabs.map((tab, index) => (
                    <React.Fragment key={tab.value}>
                      <button
                        onClick={() => setActiveTab(tab.value)}
                        className={`flex-1 py-2 text-sm font-medium transition-colors text-center ${
                          activeTab === tab.value
                            ? 'text-primary'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {tab.label}
                      </button>
                      {index < tabs.length - 1 && (
                        <Separator orientation="vertical" className="h-5" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </>
            )}
          </Card>

          {/* Profile Completion Tracking */}
          <ProfileCompletionCard userId={userId} isTasker={isTasker} />

          {/* Tab Content */}
          {isTasker && userId ? (
            <>
              {activeTab === 'profile' && (
                <ProfileFormFields
                  profile={profile}
                  setProfile={setProfile}
                  saving={saving}
                  bioLength={bioLength}
                  maxBioLength={maxBioLength}
                  handleSave={handleSave}
                />
              )}
              {activeTab === 'skills' && <SkillsSection userId={userId} />}
              {activeTab === 'areas' && <ServiceAreasSection userId={userId} />}
              {activeTab === 'portfolio' && <PortfolioSection userId={userId} />}
              {activeTab === 'availability' && <AvailabilitySection userId={userId} />}
              {activeTab === 'strikes' && <StrikesSection userId={userId} />}
            </>
          ) : (
            <ProfileFormFields
              profile={profile}
              setProfile={setProfile}
              saving={saving}
              bioLength={bioLength}
              maxBioLength={maxBioLength}
              handleSave={handleSave}
            />
          )}
        </div>
      </motion.div>
    </ResponsiveShell>
  );
};

// Profile Form Fields (without avatar section)
interface ProfileFormFieldsProps {
  profile: ProfileData;
  setProfile: (profile: ProfileData) => void;
  saving: boolean;
  bioLength: number;
  maxBioLength: number;
  handleSave: () => void;
}

const ProfileFormFields = ({
  profile,
  setProfile,
  saving,
  bioLength,
  maxBioLength,
  handleSave
}: ProfileFormFieldsProps) => (
  <div className="space-y-4">
    {/* Profile Form Fields */}
    <div className="bg-card border border-border rounded-xl p-4 space-y-4">
      {/* First Name */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-sm font-medium">
          <User className="h-4 w-4" />
          <span>First Name</span>
        </div>
        <Input
          value={profile.first_name || ""}
          onChange={(e) => setProfile({ ...profile, first_name: e.target.value })}
          placeholder="Enter your first name"
          className="text-base"
        />
      </div>

      {/* Last Name */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-sm font-medium">
          <User className="h-4 w-4" />
          <span>Last Name</span>
        </div>
        <Input
          value={profile.last_name || ""}
          onChange={(e) => setProfile({ ...profile, last_name: e.target.value })}
          placeholder="Enter your last name"
          className="text-base"
        />
      </div>

      {/* Phone Number */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Phone className="h-4 w-4" />
          <span>Phone Number</span>
        </div>
        <Input
          value={profile.phone || ""}
          onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
          placeholder="Enter your phone number"
          className="text-base"
        />
      </div>

      {/* Location */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-sm font-medium">
          <MapPin className="h-4 w-4" />
          <span>Location</span>
        </div>
        <Input
          value={profile.location || ""}
          onChange={(e) => setProfile({ ...profile, location: e.target.value })}
          placeholder="Enter your location"
          className="text-base"
        />
      </div>

      {/* User Type */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Briefcase className="h-4 w-4" />
          <span>User Type</span>
        </div>
        <Input
          value={profile.role ? profile.role.charAt(0).toUpperCase() + profile.role.slice(1) : ""}
          disabled
          className="bg-muted text-base capitalize"
        />
      </div>
    </div>

    {/* Bio Section */}
    <div className="bg-card border border-border rounded-xl p-4 space-y-2">
      <div className="text-sm font-medium">Bio</div>
      <Textarea
        value={profile.bio || ""}
        onChange={(e) => setProfile({ ...profile, bio: e.target.value.slice(0, maxBioLength) })}
        placeholder="Tell us about yourself"
        rows={4}
        className="text-base resize-none"
        maxLength={maxBioLength}
      />
      <div className="text-right text-xs text-muted-foreground">
        {bioLength}/{maxBioLength}
      </div>
    </div>

    {/* Save Button */}
    <Button
      onClick={handleSave}
      disabled={saving}
      className="w-full h-11 text-base"
    >
      {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      Save Changes
    </Button>
  </div>
);

// Profile Completion Card
interface ProfileCompletionCardProps {
  userId: string | null;
  isTasker: boolean;
}

const ProfileCompletionCard = ({ userId, isTasker }: ProfileCompletionCardProps) => {
  const { completion, loading } = useProfileCompletion(userId || undefined);

  if (loading || !completion) return null;

  const isComplete = completion.percentage === 100;
  const incompleteItems = completion.items.filter(item => !item.completed);

  // For clients, show simplified version (just basic info items)
  const clientItems = completion.items.filter(item => 
    item.label.includes('Basic info') || 
    item.label.includes('Profile picture') || 
    item.label.includes('Bio')
  );
  const clientIncompleteItems = clientItems.filter(item => !item.completed);
  const clientPercentage = clientItems.length > 0 
    ? Math.round((clientItems.filter(i => i.completed).length / clientItems.length) * 100)
    : 100;

  const displayItems = isTasker ? incompleteItems : clientIncompleteItems;
  const displayPercentage = isTasker ? completion.percentage : clientPercentage;
  const displayComplete = displayPercentage === 100;

  if (displayComplete) {
    return (
      <Card className="p-4 border-success/30 bg-success/5">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-success/10 flex items-center justify-center">
            <CheckCircle2 className="h-5 w-5 text-success" />
          </div>
          <div>
            <p className="font-semibold text-success">Profile Complete!</p>
            <p className="text-xs text-muted-foreground">
              {isTasker ? "You're all set to receive task recommendations" : "Your profile is up to date"}
            </p>
          </div>
        </div>
      </Card>
    );
  }

  const navigate = useNavigate();

  return (
    <Card className="p-4 border-warning/30 bg-warning/5">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-warning" />
            <span className="font-semibold text-sm">Complete Your Profile</span>
          </div>
          <span className="text-sm font-bold text-primary">{displayPercentage}%</span>
        </div>
        
        <Progress value={displayPercentage} className="h-2" />
        
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            {isTasker 
              ? "Complete these to start bidding on tasks:" 
              : "Complete these to finish your profile:"}
          </p>
          <div className="space-y-1.5">
            {displayItems.map((item, index) => (
              <button 
                key={index} 
                onClick={() => item.action && navigate(item.action)}
                className="flex items-center gap-2 text-xs w-full p-2 rounded-lg hover:bg-background transition-colors text-left"
              >
                <Circle className="h-3 w-3 text-warning flex-shrink-0" />
                <span className="text-muted-foreground flex-1">{item.label}</span>
                <ChevronRight className="h-3 w-3 text-muted-foreground" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
};

export default ProfilePage;

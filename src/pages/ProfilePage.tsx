import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { BottomNav } from "@/components/BottomNav";
import { useNavigate } from "react-router-dom";
import { Loader2, User, Phone, MapPin, Briefcase, Upload, ArrowLeft, CheckCircle2, Circle, Wrench, MapPinned, Images, Clock } from "lucide-react";
import { useProfileCompletion } from "@/hooks/useProfileCompletion";
import SkillsSection from "@/components/profile/SkillsSection";
import ServiceAreasSection from "@/components/profile/ServiceAreasSection";
import PortfolioSection from "@/components/profile/PortfolioSection";
import AvailabilitySection from "@/components/profile/AvailabilitySection";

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

const ProfilePage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<ProfileData>({
    first_name: "",
    last_name: "",
    phone: "",
    location: "",
    user_type: "",
    role: "",
    bio: "",
    avatar_url: "",
  });

  const { completion, loading: completionLoading } = useProfileCompletion(userId);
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
          avatar_url: profileData.avatar_url,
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
        .from("avatars")
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath);

      setProfile({ ...profile, avatar_url: publicUrl });

      toast({
        title: "Success",
        description: "Profile picture uploaded successfully",
      });
    } catch (error) {
      console.error("Error uploading avatar:", error);
      toast({
        title: "Error",
        description: "Failed to upload profile picture",
        variant: "destructive",
      });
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
          avatar_url: profile.avatar_url,
        })
        .eq("user_id", session.user.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Profile updated successfully",
      });
    } catch (error) {
      console.error("Error updating profile:", error);
      toast({
        title: "Error",
        description: "Failed to update profile",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const bioLength = profile.bio?.length || 0;
  const maxBioLength = 500;

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 px-4">
        <p className="text-muted-foreground text-center">{error}</p>
        <Button onClick={loadProfile}>Try Again</Button>
        <Button variant="ghost" onClick={() => navigate('/profile')}>Go Back</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Back Navigation */}
      <div className="bg-background border-b sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/profile')}
            className="gap-2 hover:bg-transparent p-0"
          >
            <ArrowLeft className="h-5 w-5" />
            <span className="text-base">Profile</span>
          </Button>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-3 pb-6 space-y-4">
        {/* Profile Completion Card (Taskers Only) */}
        {isTasker && completion && (
          <div className="bg-card border border-border rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Profile Completion</h3>
              <span className="text-lg font-bold text-primary">{completion.percentage}%</span>
            </div>
            <Progress value={completion.percentage} className="h-2" />
            <div className="space-y-2">
              {completion.items.map((item, index) => (
                <div key={index} className="flex items-center gap-2 text-sm">
                  {item.completed ? (
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                  ) : (
                    <Circle className="h-4 w-4 text-muted-foreground" />
                  )}
                  <span className={item.completed ? "text-muted-foreground" : "text-foreground"}>
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Complete your profile to get more task recommendations and higher match scores.
            </p>
          </div>
        )}

        {/* Tabs for Taskers, Simple Form for Clients */}
        {isTasker && userId ? (
          <Tabs defaultValue="profile" className="space-y-4">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="profile" className="text-xs px-1">
                <User className="h-4 w-4 sm:mr-1" />
                <span className="hidden sm:inline">Profile</span>
              </TabsTrigger>
              <TabsTrigger value="skills" className="text-xs px-1">
                <Wrench className="h-4 w-4 sm:mr-1" />
                <span className="hidden sm:inline">Skills</span>
              </TabsTrigger>
              <TabsTrigger value="areas" className="text-xs px-1">
                <MapPinned className="h-4 w-4 sm:mr-1" />
                <span className="hidden sm:inline">Areas</span>
              </TabsTrigger>
              <TabsTrigger value="portfolio" className="text-xs px-1">
                <Images className="h-4 w-4 sm:mr-1" />
                <span className="hidden sm:inline">Portfolio</span>
              </TabsTrigger>
              <TabsTrigger value="availability" className="text-xs px-1">
                <Clock className="h-4 w-4 sm:mr-1" />
                <span className="hidden sm:inline">Hours</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="profile" className="space-y-4">
              <ProfileForm
                profile={profile}
                setProfile={setProfile}
                uploading={uploading}
                saving={saving}
                bioLength={bioLength}
                maxBioLength={maxBioLength}
                handleAvatarUpload={handleAvatarUpload}
                handleSave={handleSave}
              />
            </TabsContent>

            <TabsContent value="skills">
              <SkillsSection userId={userId} />
            </TabsContent>

            <TabsContent value="areas">
              <ServiceAreasSection userId={userId} />
            </TabsContent>

            <TabsContent value="portfolio">
              <PortfolioSection userId={userId} />
            </TabsContent>

            <TabsContent value="availability">
              <AvailabilitySection userId={userId} />
            </TabsContent>
          </Tabs>
        ) : (
          <ProfileForm
            profile={profile}
            setProfile={setProfile}
            uploading={uploading}
            saving={saving}
            bioLength={bioLength}
            maxBioLength={maxBioLength}
            handleAvatarUpload={handleAvatarUpload}
            handleSave={handleSave}
          />
        )}
      </div>
      <BottomNav />
    </div>
  );
};

// Extracted Profile Form component
interface ProfileFormProps {
  profile: ProfileData;
  setProfile: (profile: ProfileData) => void;
  uploading: boolean;
  saving: boolean;
  bioLength: number;
  maxBioLength: number;
  handleAvatarUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleSave: () => void;
}

const ProfileForm = ({
  profile,
  setProfile,
  uploading,
  saving,
  bioLength,
  maxBioLength,
  handleAvatarUpload,
  handleSave,
}: ProfileFormProps) => (
  <div className="space-y-4">
    {/* Profile Picture Section */}
    <div className="bg-card border border-border rounded-xl p-6 space-y-4">
      <div className="flex justify-center">
        <Avatar className="h-32 w-32 border-2 border-border">
          <AvatarImage src={profile.avatar_url || undefined} />
          <AvatarFallback className="text-2xl">
            {profile.first_name?.[0] || ''}
            {profile.last_name?.[0] || ''}
          </AvatarFallback>
        </Avatar>
      </div>

      <div className="text-center space-y-2">
        <h2 className="text-xl font-semibold">Profile Picture</h2>
        <p className="text-sm text-muted-foreground">
          Upload a professional photo to help clients recognize you
        </p>
      </div>

      <Button
        variant="default"
        className="w-full gap-2"
        onClick={() => document.getElementById('avatar-upload')?.click()}
        disabled={uploading}
      >
        <Upload className="h-4 w-4" />
        {uploading ? "Uploading..." : "Upload Photo"}
      </Button>
      <input
        id="avatar-upload"
        type="file"
        accept="image/*"
        onChange={handleAvatarUpload}
        className="hidden"
      />
    </div>

    {/* Profile Form Fields */}
    <div className="bg-card border border-border rounded-xl p-6 space-y-6">
      {/* First Name */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium">
          <User className="h-4 w-4" />
          <span>First Name</span>
        </div>
        <Input
          value={profile.first_name || ""}
          onChange={(e) =>
            setProfile({ ...profile, first_name: e.target.value })
          }
          placeholder="Enter your first name"
          className="text-base border-2 border-border"
        />
      </div>

      {/* Last Name */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium">
          <User className="h-4 w-4" />
          <span>Last Name</span>
        </div>
        <Input
          value={profile.last_name || ""}
          onChange={(e) =>
            setProfile({ ...profile, last_name: e.target.value })
          }
          placeholder="Enter your last name"
          className="text-base border-2 border-border"
        />
      </div>

      {/* Phone Number */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Phone className="h-4 w-4" />
          <span>Phone Number</span>
        </div>
        <Input
          value={profile.phone || ""}
          onChange={(e) =>
            setProfile({ ...profile, phone: e.target.value })
          }
          placeholder="Enter your phone number"
          className="text-base border-2 border-border"
        />
      </div>

      {/* Location */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium">
          <MapPin className="h-4 w-4" />
          <span>Location</span>
        </div>
        <Input
          value={profile.location || ""}
          onChange={(e) =>
            setProfile({ ...profile, location: e.target.value })
          }
          placeholder="Enter your location"
          className="text-base border-2 border-border"
        />
      </div>

      {/* User Type */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Briefcase className="h-4 w-4" />
          <span>User Type</span>
        </div>
        <Input
          value={profile.role ? profile.role.charAt(0).toUpperCase() + profile.role.slice(1) : ""}
          disabled
          className="bg-muted text-base border-2 border-border capitalize"
        />
      </div>
    </div>

    {/* Bio Section */}
    <div className="bg-card border border-border rounded-xl p-6 space-y-3">
      <div className="text-sm font-medium">Bio</div>
      <Textarea
        value={profile.bio || ""}
        onChange={(e) =>
          setProfile({ ...profile, bio: e.target.value.slice(0, maxBioLength) })
        }
        placeholder="Tell us about yourself"
        rows={5}
        className="text-base resize-none border-2 border-border"
        maxLength={maxBioLength}
      />
      <div className="text-right text-sm text-muted-foreground">
        {bioLength}/{maxBioLength} characters
      </div>
    </div>

    {/* Save Button */}
    <Button
      onClick={handleSave}
      disabled={saving}
      className="w-full h-12 text-base bg-primary hover:bg-primary/90"
    >
      {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      Save Changes
    </Button>
  </div>
);

export default ProfilePage;

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { BottomNav } from "@/components/BottomNav";
import { useNavigate } from "react-router-dom";
import { Loader2, User, Phone, MapPin, Briefcase, Upload, ArrowLeft } from "lucide-react";

interface ProfileData {
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  location: string | null;
  user_type: string | null;
  bio: string | null;
  avatar_url: string | null;
}

const ProfilePage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [profile, setProfile] = useState<ProfileData>({
    first_name: "",
    last_name: "",
    phone: "",
    location: "",
    user_type: "",
    bio: "",
    avatar_url: "",
  });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate("/auth");
        return;
      }

      const { data: profileData, error } = await supabase
        .from("profiles")
        .select("first_name, last_name, phone, location, user_type, bio, avatar_url")
        .eq("user_id", session.user.id)
        .single();

      if (error) throw error;

      if (profileData) {
        setProfile({
          first_name: profileData.first_name,
          last_name: profileData.last_name,
          phone: profileData.phone,
          location: profileData.location,
          user_type: profileData.user_type,
          bio: profileData.bio,
          avatar_url: profileData.avatar_url,
        });
      }
    } catch (error) {
      console.error("Error loading profile:", error);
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
    setLoading(true);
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
      setLoading(false);
    }
  };

  const bioLength = profile.bio?.length || 0;
  const maxBioLength = 500;

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Simplified Back Navigation */}
      <div className="bg-card border-b sticky top-0 z-10 shadow-sm">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/profile')}
            className="gap-2 hover:bg-accent"
          >
            <ArrowLeft className="h-5 w-5 text-foreground" />
            <span className="text-base font-medium text-foreground">Back to Profile</span>
          </Button>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        {/* Profile Picture Section */}
        <div className="bg-card rounded-lg border shadow-sm p-6 space-y-4">
          <div className="flex justify-center">
            <Avatar className="h-32 w-32 ring-2 ring-primary/10">
              <AvatarImage src={profile.avatar_url || undefined} />
              <AvatarFallback className="text-2xl bg-primary/10 text-primary font-semibold">
                {profile.first_name?.[0] || 'U'}
                {profile.last_name?.[0] || 'P'}
              </AvatarFallback>
            </Avatar>
          </div>

          <div className="text-center space-y-2">
            <h2 className="text-xl font-bold text-foreground">Profile Picture</h2>
            <p className="text-sm text-muted-foreground font-medium">
              Upload a professional photo to help clients recognize you
            </p>
          </div>

          <Button
            variant="default"
            className="w-full gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
            onClick={() => document.getElementById('avatar-upload')?.click()}
            disabled={uploading}
          >
            <Upload className="h-5 w-5" />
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
        <div className="bg-card rounded-lg border shadow-sm p-6 space-y-6">
          {/* First Name */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <User className="h-5 w-5 text-primary" />
              <span>First Name</span>
            </div>
            <Input
              value={profile.first_name || ""}
              onChange={(e) =>
                setProfile({ ...profile, first_name: e.target.value })
              }
              placeholder="Enter your first name"
              className="text-base h-11 border-2 border-border focus-visible:border-primary bg-background"
            />
          </div>

          {/* Last Name */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <User className="h-5 w-5 text-primary" />
              <span>Last Name</span>
            </div>
            <Input
              value={profile.last_name || ""}
              onChange={(e) =>
                setProfile({ ...profile, last_name: e.target.value })
              }
              placeholder="Enter your last name"
              className="text-base h-11 border-2 border-border focus-visible:border-primary bg-background"
            />
          </div>

          {/* Phone Number */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Phone className="h-5 w-5 text-primary" />
              <span>Phone Number</span>
            </div>
            <Input
              value={profile.phone || ""}
              onChange={(e) =>
                setProfile({ ...profile, phone: e.target.value })
              }
              placeholder="Enter your phone number"
              className="text-base h-11 border-2 border-border focus-visible:border-primary bg-background"
            />
          </div>

          {/* Location */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <MapPin className="h-5 w-5 text-primary" />
              <span>Location</span>
            </div>
            <Input
              value={profile.location || ""}
              onChange={(e) =>
                setProfile({ ...profile, location: e.target.value })
              }
              placeholder="Enter your location"
              className="text-base h-11 border-2 border-border focus-visible:border-primary bg-background"
            />
          </div>

          {/* User Type */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Briefcase className="h-5 w-5 text-muted-foreground" />
              <span>User Type</span>
            </div>
            <Input
              value={profile.user_type || ""}
              disabled
              className="bg-muted/50 text-base h-11 font-medium"
            />
          </div>
        </div>

        {/* Bio Section */}
        <div className="bg-card rounded-lg border shadow-sm p-6 space-y-3">
          <div className="text-sm font-semibold text-foreground">Bio</div>
          <Textarea
            value={profile.bio || ""}
            onChange={(e) =>
              setProfile({ ...profile, bio: e.target.value.slice(0, maxBioLength) })
            }
            placeholder="Tell us about yourself..."
            rows={5}
            className="text-base resize-none border-2 border-border focus-visible:border-primary bg-background"
            maxLength={maxBioLength}
          />
          <div className="text-right text-sm font-medium text-muted-foreground">
            {bioLength}/{maxBioLength} characters
          </div>
        </div>

        {/* Save Button */}
        <Button
          onClick={handleSave}
          disabled={loading}
          className="w-full h-12 text-base font-semibold shadow-md"
        >
          {loading && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
          Save Changes
        </Button>
      </div>
      <BottomNav />
    </div>
  );
};

export default ProfilePage;

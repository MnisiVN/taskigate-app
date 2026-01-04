import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { useTradeSafeToken } from "@/hooks/useTradeSafeToken";
import { 
  User, Lock, Globe, Shield, LogOut, ArrowLeft, Bell, 
  Camera, Loader2, Phone, MapPin, CreditCard, Building2,
  FileText, ChevronRight
} from "lucide-react";
import { ResponsiveShell } from "@/components/layout/ResponsiveShell";
import { SettingsTab } from "@/components/profile/SettingsTab";
import { Separator } from "@/components/ui/separator";

type SettingsSection = 'personal' | 'bank-account' | 'payment-policy' | 'notifications' | 'security' | 'language' | 'terms';

interface ProfileData {
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  location: string | null;
  bio: string | null;
  avatar_url: string | null;
}

const Settings = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  const [activeSection, setActiveSection] = useState<SettingsSection>('personal');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [profile, setProfile] = useState<ProfileData>({
    first_name: "",
    last_name: "",
    phone: "",
    location: "",
    bio: "",
    avatar_url: ""
  });

  // TradeSafe token for bank/payment sections
  const { data: tokenInfo, isLoading: tokenLoading, refetch: refetchToken } = useTradeSafeToken(user?.id);
  const tokenId = tokenInfo?.tokenId;
  const tokenData = tokenInfo?.tokenData;

  useEffect(() => {
    loadProfile();
  }, [user?.id]);

  const loadProfile = async () => {
    if (!user?.id) return;
    
    try {
      setLoading(true);
      const { data: profileData, error } = await supabase
        .from("profiles")
        .select("first_name, last_name, phone, location, bio, avatar_url")
        .eq("user_id", user.id)
        .single();
      
      if (error) throw error;
      if (profileData) {
        setProfile({
          first_name: profileData.first_name,
          last_name: profileData.last_name,
          phone: profileData.phone,
          location: profileData.location,
          bio: profileData.bio,
          avatar_url: profileData.avatar_url
        });
      }
    } catch (err) {
      console.error("Error loading profile:", err);
      toast({
        title: "Error",
        description: "Failed to load profile",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user?.id) return;
    
    setUploading(true);
    try {
      const fileExt = file.name.split(".").pop();
      const filePath = `${user.id}/avatar.${fileExt}`;
      const { error: uploadError } = await supabase.storage
        .from("task-attachments")
        .upload(filePath, file, { upsert: true });
      
      if (uploadError) throw uploadError;
      
      const { data: { publicUrl } } = supabase.storage.from("task-attachments").getPublicUrl(filePath);
      setProfile({ ...profile, avatar_url: publicUrl });
      
      // Save immediately
      await supabase
        .from("profiles")
        .update({ avatar_url: publicUrl })
        .eq("user_id", user.id);
      
      toast({ title: "Success", description: "Profile picture updated" });
    } catch (error) {
      console.error("Error uploading avatar:", error);
      toast({ title: "Error", description: "Failed to upload picture", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!user?.id) return;
    
    setSaving(true);
    try {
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
        .eq("user_id", user.id);
      
      if (error) throw error;
      toast({ title: "Success", description: "Profile updated successfully" });
    } catch (error) {
      console.error("Error updating profile:", error);
      toast({ title: "Error", description: "Failed to update profile", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
      navigate('/auth');
      toast({
        title: "Signed out",
        description: "You have been successfully signed out.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to sign out. Please try again.",
        variant: "destructive",
      });
    }
  };

  const bioLength = profile.bio?.length || 0;
  const maxBioLength = 500;

  const menuItems: { id: SettingsSection; icon: typeof User; label: string; description: string }[] = [
    { id: 'personal', icon: User, label: 'Personal Information', description: 'Update your personal details' },
    { id: 'bank-account', icon: Building2, label: 'Bank Account', description: 'Manage your bank details' },
    { id: 'payment-policy', icon: CreditCard, label: 'Payment Policy', description: 'Configure payout settings' },
    { id: 'notifications', icon: Bell, label: 'Notifications', description: 'Manage notification preferences' },
    { id: 'security', icon: Lock, label: 'Privacy & Security', description: 'Password and security settings' },
    { id: 'language', icon: Globe, label: 'Language & Region', description: 'English (South Africa)' },
    { id: 'terms', icon: FileText, label: 'Terms & Policies', description: 'Review our terms and conditions' },
  ];

  if (loading) {
    return (
      <ResponsiveShell hideBottomNav>
        <div className="min-h-screen bg-background flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </ResponsiveShell>
    );
  }

  return (
    <ResponsiveShell hideBottomNav>
      <div className="min-h-screen bg-background">
        {/* Mobile Header */}
        <div className="bg-background border-b border-border sticky top-0 z-10 lg:hidden">
          <div className="flex items-center gap-2 p-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="shrink-0 h-9 w-9"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <span className="text-base font-normal text-foreground">Account Settings</span>
          </div>
        </div>

        {/* Desktop Header */}
        <div className="hidden lg:block border-b border-border bg-card px-6 py-4">
          <h1 className="text-2xl font-bold text-foreground">Account Settings</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage your account preferences and security</p>
        </div>
        
        <main className="px-4 py-6 lg:px-6 lg:py-6">
          <div className="max-w-4xl mx-auto">
            {/* Desktop: Two Column Layout */}
            <div className="lg:grid lg:grid-cols-[280px_1fr] lg:gap-6">
              {/* Sidebar Navigation (Desktop) */}
              <div className="hidden lg:block space-y-2">
                {menuItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setActiveSection(item.id)}
                    className={`w-full p-3 flex items-center gap-3 rounded-lg text-left transition-colors ${
                      activeSection === item.id
                        ? 'bg-primary/10 text-primary'
                        : 'hover:bg-accent/50 text-foreground'
                    }`}
                  >
                    <item.icon className="h-5 w-5" />
                    <span className="font-medium text-sm">{item.label}</span>
                  </button>
                ))}
                
                <Separator className="my-4" />
                
                <Button 
                  variant="destructive" 
                  className="w-full gap-2"
                  onClick={handleSignOut}
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </Button>
              </div>

              {/* Mobile: Menu Cards when no section selected, or show section content */}
              <div className="lg:hidden">
                {activeSection === 'personal' ? (
                  <>
                    {/* Mobile Menu */}
                    <div className="space-y-3 mb-6">
                      {menuItems.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => setActiveSection(item.id)}
                          className={`w-full p-4 flex items-center gap-4 rounded-xl border transition-colors text-left ${
                            activeSection === item.id
                              ? 'bg-primary/5 border-primary/30'
                              : 'bg-card border-border hover:bg-accent/5'
                          }`}
                        >
                          <div className={`h-10 w-10 rounded-full flex items-center justify-center ${
                            activeSection === item.id ? 'bg-primary/10' : 'bg-muted'
                          }`}>
                            <item.icon className={`h-5 w-5 ${activeSection === item.id ? 'text-primary' : 'text-muted-foreground'}`} />
                          </div>
                          <div className="flex-1">
                            <p className="font-medium">{item.label}</p>
                            <p className="text-sm text-muted-foreground">{item.description}</p>
                          </div>
                          <ChevronRight className="h-5 w-5 text-muted-foreground" />
                        </button>
                      ))}
                    </div>
                    
                    <Button 
                      variant="destructive" 
                      className="w-full gap-2"
                      onClick={handleSignOut}
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </Button>
                  </>
                ) : (
                  <div className="space-y-4">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setActiveSection('personal')}
                      className="gap-2 p-0"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Back to Settings
                    </Button>
                    
                    <SectionContent
                      activeSection={activeSection}
                      profile={profile}
                      setProfile={setProfile}
                      saving={saving}
                      uploading={uploading}
                      bioLength={bioLength}
                      maxBioLength={maxBioLength}
                      handleSaveProfile={handleSaveProfile}
                      handleAvatarUpload={handleAvatarUpload}
                      tokenId={tokenId}
                      tokenData={tokenData}
                      tokenLoading={tokenLoading}
                      refetchToken={refetchToken}
                      navigate={navigate}
                    />
                  </div>
                )}
              </div>

              {/* Desktop: Content Area */}
              <div className="hidden lg:block">
                <SectionContent
                  activeSection={activeSection}
                  profile={profile}
                  setProfile={setProfile}
                  saving={saving}
                  uploading={uploading}
                  bioLength={bioLength}
                  maxBioLength={maxBioLength}
                  handleSaveProfile={handleSaveProfile}
                  handleAvatarUpload={handleAvatarUpload}
                  tokenId={tokenId}
                  tokenData={tokenData}
                  tokenLoading={tokenLoading}
                  refetchToken={refetchToken}
                  navigate={navigate}
                />
              </div>
            </div>
          </div>
        </main>
      </div>
    </ResponsiveShell>
  );
};

// Section Content Component
interface SectionContentProps {
  activeSection: SettingsSection;
  profile: ProfileData;
  setProfile: (profile: ProfileData) => void;
  saving: boolean;
  uploading: boolean;
  bioLength: number;
  maxBioLength: number;
  handleSaveProfile: () => void;
  handleAvatarUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  tokenId: string | null | undefined;
  tokenData: any;
  tokenLoading: boolean;
  refetchToken: () => void;
  navigate: (path: string) => void;
}

const SectionContent = ({
  activeSection,
  profile,
  setProfile,
  saving,
  uploading,
  bioLength,
  maxBioLength,
  handleSaveProfile,
  handleAvatarUpload,
  tokenId,
  tokenData,
  tokenLoading,
  refetchToken,
  navigate
}: SectionContentProps) => {
  switch (activeSection) {
    case 'personal':
      return (
        <div className="space-y-4">
          {/* Profile Picture Section */}
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="relative">
                <label htmlFor="settings-avatar-upload" className="cursor-pointer group">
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
                  id="settings-avatar-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                  disabled={uploading}
                />
              </div>
              <div>
                <h3 className="font-semibold">Profile Picture</h3>
                <p className="text-sm text-muted-foreground">Click to upload a new photo</p>
              </div>
            </div>
          </Card>

          {/* Personal Info Form */}
          <Card className="p-4 space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <User className="h-4 w-4" />
                First Name
              </label>
              <Input
                value={profile.first_name || ""}
                onChange={(e) => setProfile({ ...profile, first_name: e.target.value })}
                placeholder="Enter your first name"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <User className="h-4 w-4" />
                Last Name
              </label>
              <Input
                value={profile.last_name || ""}
                onChange={(e) => setProfile({ ...profile, last_name: e.target.value })}
                placeholder="Enter your last name"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <Phone className="h-4 w-4" />
                Phone Number
              </label>
              <Input
                value={profile.phone || ""}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                placeholder="Enter your phone number"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Location
              </label>
              <Input
                value={profile.location || ""}
                onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                placeholder="Enter your location"
              />
            </div>
          </Card>

          {/* Bio Section */}
          <Card className="p-4 space-y-2">
            <label className="text-sm font-medium">Bio</label>
            <Textarea
              value={profile.bio || ""}
              onChange={(e) => setProfile({ ...profile, bio: e.target.value.slice(0, maxBioLength) })}
              placeholder="Tell us about yourself"
              rows={4}
              className="resize-none"
              maxLength={maxBioLength}
            />
            <div className="text-right text-xs text-muted-foreground">
              {bioLength}/{maxBioLength}
            </div>
          </Card>

          <Button
            onClick={handleSaveProfile}
            disabled={saving}
            className="w-full"
          >
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Changes
          </Button>
        </div>
      );

    case 'bank-account':
    case 'payment-policy':
      if (tokenLoading) {
        return (
          <Card className="p-8 flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </Card>
        );
      }
      
      if (!tokenId || !tokenData) {
        return (
          <Card className="p-6">
            <div className="text-center space-y-4">
              <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mx-auto">
                <Shield className="h-6 w-6 text-muted-foreground" />
              </div>
              <div>
                <h3 className="font-semibold">Payment Account Not Set Up</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  You need to set up your TradeSafe account to manage bank details and payment policies.
                </p>
              </div>
              <Button onClick={() => navigate('/wallet')}>
                Set Up Payment Account
              </Button>
            </div>
          </Card>
        );
      }

      return (
        <SettingsTab
          tokenId={tokenId}
          tokenData={tokenData}
          onUpdate={() => refetchToken()}
          activeSection={activeSection}
        />
      );

    case 'notifications':
      return (
        <Card className="p-6">
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold text-lg">Notification Preferences</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Manage how you receive notifications
              </p>
            </div>
            <Button onClick={() => navigate('/notifications-settings')} className="w-full">
              Manage Notifications
            </Button>
          </div>
        </Card>
      );

    case 'security':
      return (
        <Card className="p-6">
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold text-lg">Privacy & Security</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Manage your password and security settings
              </p>
            </div>
            <div className="space-y-3">
              <Button variant="outline" className="w-full justify-start gap-3" disabled>
                <Lock className="h-4 w-4" />
                Change Password
                <span className="ml-auto text-xs text-muted-foreground">Coming soon</span>
              </Button>
              <Button variant="outline" className="w-full justify-start gap-3 text-destructive hover:text-destructive" disabled>
                <Shield className="h-4 w-4" />
                Delete Account
                <span className="ml-auto text-xs text-muted-foreground">Coming soon</span>
              </Button>
            </div>
          </div>
        </Card>
      );

    case 'language':
      return (
        <Card className="p-6">
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold text-lg">Language & Region</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Currently set to English (South Africa)
              </p>
            </div>
            <div className="p-4 bg-muted rounded-lg">
              <div className="flex items-center gap-3">
                <Globe className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">English (South Africa)</p>
                  <p className="text-sm text-muted-foreground">ZAR - South African Rand</p>
                </div>
              </div>
            </div>
          </div>
        </Card>
      );

    case 'terms':
      return (
        <Card className="p-6">
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold text-lg">Terms & Policies</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Review our terms of service and privacy policy
              </p>
            </div>
            <div className="space-y-3">
              <Button variant="outline" className="w-full justify-start gap-3">
                <FileText className="h-4 w-4" />
                Terms of Service
                <ChevronRight className="h-4 w-4 ml-auto" />
              </Button>
              <Button variant="outline" className="w-full justify-start gap-3">
                <Shield className="h-4 w-4" />
                Privacy Policy
                <ChevronRight className="h-4 w-4 ml-auto" />
              </Button>
              <Button variant="outline" className="w-full justify-start gap-3">
                <FileText className="h-4 w-4" />
                Community Guidelines
                <ChevronRight className="h-4 w-4 ml-auto" />
              </Button>
            </div>
          </div>
        </Card>
      );

    default:
      return null;
  }
};

export default Settings;

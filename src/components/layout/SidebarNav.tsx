import { useState, useEffect } from "react";
import { Home, Compass, ClipboardList, MessageCircle, LogOut, Settings, PlusCircle, Wallet, Bell, ChevronDown, Calendar, Star, Heart, Shield, FileText, User, HelpCircle, BarChart3, Receipt } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useNotifications } from "@/hooks/useNotifications";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

const mainNavItems = [
  { to: "/", icon: Home, label: "Home" },
  { to: "/discover", icon: Compass, label: "Discover" },
  { to: "/my-tasks", icon: ClipboardList, label: "My Tasks" },
  { to: "/messages", icon: MessageCircle, label: "Messages" },
];

const financesItems = [
  { to: "/wallet", icon: Wallet, label: "Wallet" },
  { to: "/transactions", icon: Receipt, label: "Transactions" },
  { to: "/analytics", icon: BarChart3, label: "Analytics" },
];

const activityItems = [
  { to: "/calendar", icon: Calendar, label: "Calendar" },
  { to: "/reviews", icon: Star, label: "Reviews" },
  { to: "/favorites", icon: Heart, label: "Favorites" },
  { to: "/disputes", icon: Shield, label: "Disputes" },
];

const settingsItems = [
  { to: "/profile-page", icon: User, label: "My Profile" },
  { to: "/notifications-settings", icon: Bell, label: "Notification Prefs" },
  { to: "/settings", icon: Settings, label: "Account Settings" },
  { to: "/documents", icon: FileText, label: "Documents" },
];

export const SidebarNav = () => {
  const { user, profile } = useAuth();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  // Determine which sections should be open based on current route
  const isFinancesRoute = financesItems.some(item => location.pathname === item.to);
  const isActivityRoute = activityItems.some(item => location.pathname === item.to);
  const isSettingsRoute = settingsItems.some(item => location.pathname === item.to);

  const [financesOpen, setFinancesOpen] = useState(isFinancesRoute);
  const [activityOpen, setActivityOpen] = useState(isActivityRoute);
  const [settingsOpen, setSettingsOpen] = useState(isSettingsRoute);

  // Auto-expand section when navigating to a sub-route
  useEffect(() => {
    if (isFinancesRoute) setFinancesOpen(true);
    if (isActivityRoute) setActivityOpen(true);
    if (isSettingsRoute) setSettingsOpen(true);
  }, [location.pathname, isFinancesRoute, isActivityRoute, isSettingsRoute]);

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast({
        title: "Error",
        description: "Failed to log out. Please try again.",
        variant: "destructive",
      });
    } else {
      navigate("/auth");
    }
  };

  const userName = profile 
    ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim() 
    : user?.email || '';
  
  const userInitials = profile?.first_name && profile?.last_name
    ? `${profile.first_name[0]}${profile.last_name[0]}`.toUpperCase()
    : user?.email?.[0].toUpperCase() || 'U';

  const renderNavItem = (item: { to: string; icon: React.ElementType; label: string }, isSubItem = false) => (
    <NavLink
      key={item.to}
      to={item.to}
      className={cn(
        "flex items-center gap-3 rounded-lg transition-all duration-200 hover:bg-accent/50",
        isSubItem ? "px-3 py-2 pl-9" : "px-3 py-2.5"
      )}
    >
      {({ isActive }) => (
        <>
          <item.icon className={cn(
            "transition-all duration-200",
            isSubItem ? "w-4 h-4" : "w-5 h-5",
            isActive ? "text-primary" : "text-muted-foreground"
          )} />
          <span className={cn(
            "font-medium transition-all duration-200",
            isSubItem ? "text-xs" : "text-sm",
            isActive ? "text-primary" : "text-muted-foreground"
          )}>
            {item.label}
          </span>
          {item.label === "Messages" && unreadCount > 0 && (
            <span className="ml-auto px-2 py-0.5 text-xs font-bold rounded-full bg-destructive text-destructive-foreground">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </>
      )}
    </NavLink>
  );

  const renderCollapsibleSection = (
    title: string,
    icon: React.ElementType,
    items: typeof financesItems,
    isOpen: boolean,
    setIsOpen: (open: boolean) => void
  ) => {
    const Icon = icon;
    const hasActiveItem = items.some(item => location.pathname === item.to);

    return (
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger className="w-full">
          <div className={cn(
            "flex items-center justify-between px-3 py-2.5 rounded-lg transition-all duration-200 hover:bg-accent/50",
            hasActiveItem && "text-primary"
          )}>
            <div className="flex items-center gap-3">
              <Icon className={cn(
                "w-5 h-5",
                hasActiveItem ? "text-primary" : "text-muted-foreground"
              )} />
              <span className={cn(
                "text-sm font-medium",
                hasActiveItem ? "text-primary" : "text-muted-foreground"
              )}>
                {title}
              </span>
            </div>
            <ChevronDown className={cn(
              "w-4 h-4 text-muted-foreground transition-transform duration-200",
              isOpen && "rotate-180"
            )} />
          </div>
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-0.5 mt-0.5">
          {items.map(item => renderNavItem(item, true))}
        </CollapsibleContent>
      </Collapsible>
    );
  };

  return (
    <aside className="hidden lg:flex fixed left-0 top-0 h-screen w-64 bg-sidebar border-r border-border flex-col z-40">
      {/* Logo */}
      <div className="h-16 flex items-center px-6 border-b border-border">
        <h1 className="text-xl font-bold text-foreground">Taskigate</h1>
      </div>

      {/* User Profile - clickable to edit profile */}
      {user && (
        <div 
          className="p-4 border-b border-border cursor-pointer hover:bg-accent/30 transition-colors"
          onClick={() => navigate('/profile-page')}
        >
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              {profile?.avatar_url ? (
                <AvatarImage src={profile.avatar_url} alt={userName} />
              ) : (
                <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                  {userInitials}
                </AvatarFallback>
              )}
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{userName || 'User'}</p>
              <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="px-4 py-3">
        <Button 
          onClick={() => navigate('/post-task-options')} 
          className="w-full justify-start gap-2"
          size="sm"
        >
          <PlusCircle className="h-4 w-4" />
          Post a Task
        </Button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-2 overflow-y-auto">
        {/* Main Navigation */}
        <div className="space-y-1">
          {mainNavItems.map(item => renderNavItem(item))}
        </div>

        {/* Notifications - Standalone */}
        <div className="mt-4 pt-4 border-t border-border">
          <NavLink
            to="/notifications"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 hover:bg-accent/50"
          >
            {({ isActive }) => (
              <>
                <Bell className={cn(
                  "w-5 h-5",
                  isActive ? "text-primary" : "text-muted-foreground"
                )} />
                <span className={cn(
                  "text-sm font-medium",
                  isActive ? "text-primary" : "text-muted-foreground"
                )}>
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <span className="ml-auto px-2 py-0.5 text-xs font-bold rounded-full bg-destructive text-destructive-foreground">
                    {unreadCount}
                  </span>
                )}
              </>
            )}
          </NavLink>
        </div>

        {/* Collapsible Sections */}
        <div className="mt-4 pt-4 border-t border-border space-y-1">
          {renderCollapsibleSection("Finances", Wallet, financesItems, financesOpen, setFinancesOpen)}
          {renderCollapsibleSection("Activity", Calendar, activityItems, activityOpen, setActivityOpen)}
          {renderCollapsibleSection("Settings", Settings, settingsItems, settingsOpen, setSettingsOpen)}
        </div>

        {/* Help Center */}
        <div className="mt-4 pt-4 border-t border-border">
          <NavLink
            to="/support"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 hover:bg-accent/50"
          >
            {({ isActive }) => (
              <>
                <HelpCircle className={cn(
                  "w-5 h-5",
                  isActive ? "text-primary" : "text-muted-foreground"
                )} />
                <span className={cn(
                  "text-sm font-medium",
                  isActive ? "text-primary" : "text-muted-foreground"
                )}>
                  Help Center
                </span>
              </>
            )}
          </NavLink>
        </div>
      </nav>

      {/* Logout Button */}
      {user && (
        <div className="p-4 border-t border-border">
          <Button 
            variant="ghost" 
            onClick={handleLogout}
            className="w-full justify-start gap-2 text-destructive hover:text-destructive hover:bg-destructive/10"
          >
            <LogOut className="h-4 w-4" />
            Log out
          </Button>
        </div>
      )}
    </aside>
  );
};

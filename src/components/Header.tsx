import { Menu, LogOut, User, Home, MessageSquare, Bell, PlusCircle, Search, ListTodo, Briefcase, Settings } from "lucide-react";
import { Button } from "./ui/button";
import { Link, useLocation, useNavigate } from "react-router-dom";
import taskigateWordmark from "@/assets/taskigate-wordmark-white.svg";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { NotificationsDropdown } from "./NotificationsDropdown";
import { useQuery } from "@tanstack/react-query";
import { ThemeToggle } from "./ThemeToggle";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

interface UserProfile {
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
}

export const Header = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const isActive = (path: string) => location.pathname === path;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user } = useAuth();
  const [userRole, setUserRole] = useState<string>('client');
  const { toast } = useToast();

  const { data: userProfile } = useQuery({
    queryKey: ['user-profile', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await supabase
        .from('profiles')
        .select('first_name, last_name, avatar_url')
        .eq('user_id', user.id)
        .single();
      return data as UserProfile | null;
    },
    enabled: !!user?.id,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });

  useEffect(() => {
    if (user) {
      setUserRole(user.user_metadata?.role || 'client');
    }
  }, [user]);

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast({
        title: "Error",
        description: "Failed to log out. Please try again.",
        variant: "destructive",
      });
    } else {
      navigate("/login");
    }
  };

  const userName = userProfile ? `${userProfile.first_name || ''} ${userProfile.last_name || ''}`.trim() : user?.email || '';
  const userInitials = userProfile?.first_name && userProfile?.last_name
    ? `${userProfile.first_name[0]}${userProfile.last_name[0]}`.toUpperCase()
    : user?.email?.[0].toUpperCase() || 'U';
  
  // Determine what to show in header based on current route
  const isHomeRoute = location.pathname === '/' || location.pathname === '/client-home' || location.pathname === '/tasker-dashboard';
  const getHeaderTitle = () => {
    if (isHomeRoute) return null; // Show wordmark
    if (location.pathname === '/browse') return 'Browse';
    if (location.pathname === '/my-tasks') return 'My Tasks';
    if (location.pathname === '/messages') return 'Messages';
    if (location.pathname === '/more' || location.pathname.startsWith('/my-office')) return 'More';
    return null; // Show wordmark for other routes
  };
  
  const headerTitle = getHeaderTitle();
  
  return (
    <header className="sticky top-0 z-50 w-full bg-primary relative overflow-hidden">
      <div className="absolute top-0 right-0 w-64 h-64 bg-primary-foreground opacity-5 rounded-full -translate-y-32 translate-x-32"></div>
      <div className="absolute bottom-0 left-0 w-48 h-48 bg-primary-foreground opacity-5 rounded-full translate-y-24 -translate-x-24"></div>
      <div className="w-full flex h-16 items-center justify-between px-2 relative z-10">
        <div className="flex items-center gap-1">
          {/* Mobile Menu - Only for authenticated users */}
          {user && (
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/10 p-0">
                  <Menu className="h-6 w-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[300px] bg-background">
                <SheetHeader>
                  <SheetTitle className="text-left">
                    <img src={taskigateWordmark} alt="Taskigate" className="h-5" />
                  </SheetTitle>
                </SheetHeader>
                
                <nav className="flex flex-col gap-4 mt-8">
                  <div className="space-y-1">
                    <Link to={userRole === 'tasker' ? '/browse' : '/home'} onClick={() => setMobileMenuOpen(false)}>
                      <Button 
                        variant="ghost" 
                        className={`w-full justify-start ${isActive("/home") || isActive("/browse") ? "bg-accent text-accent-foreground" : ""}`}
                      >
                        <Home className="h-4 w-4 mr-3" />
                        Home
                      </Button>
                    </Link>
                    
                    <Link to="/post-task" onClick={() => setMobileMenuOpen(false)}>
                      <Button 
                        variant="ghost" 
                        className={`w-full justify-start ${isActive("/post-task") 
                          ? "bg-primary text-primary-foreground font-semibold hover:bg-primary/90" 
                          : "bg-accent/10 hover:bg-accent/20 text-accent font-semibold"
                        }`}
                      >
                        <PlusCircle className="h-4 w-4 mr-3" />
                        Post a Task
                      </Button>
                    </Link>
                    
                    <Link to="/browse" onClick={() => setMobileMenuOpen(false)}>
                      <Button 
                        variant="ghost" 
                        className={`w-full justify-start ${isActive("/browse") ? "bg-accent text-accent-foreground" : ""}`}
                      >
                        <Search className="h-4 w-4 mr-3" />
                        Browse Tasks
                      </Button>
                    </Link>
                    
                    <Link to="/my-tasks" onClick={() => setMobileMenuOpen(false)}>
                      <Button 
                        variant="ghost" 
                        className={`w-full justify-start ${isActive("/my-tasks") ? "bg-accent text-accent-foreground" : ""}`}
                      >
                        <ListTodo className="h-4 w-4 mr-3" />
                        My Tasks
                      </Button>
                    </Link>
                    
                    <Link to="/messages" onClick={() => setMobileMenuOpen(false)}>
                      <Button 
                        variant="ghost" 
                        className={`w-full justify-start ${isActive("/messages") ? "bg-accent text-accent-foreground" : ""}`}
                      >
                        <MessageSquare className="h-4 w-4 mr-3" />
                        Messages
                      </Button>
                    </Link>
                    
                    <Link to="/notifications" onClick={() => setMobileMenuOpen(false)}>
                      <Button 
                        variant="ghost" 
                        className={`w-full justify-start ${isActive("/notifications") ? "bg-accent text-accent-foreground" : ""}`}
                      >
                        <Bell className="h-4 w-4 mr-3" />
                        Notifications
                      </Button>
                    </Link>
                    
                    <Link to="/my-office" onClick={() => setMobileMenuOpen(false)}>
                      <Button 
                        variant="ghost" 
                        className={`w-full justify-start ${isActive("/my-office") ? "bg-accent text-accent-foreground" : ""}`}
                      >
                        <Briefcase className="h-4 w-4 mr-3" />
                        My Office
                      </Button>
                    </Link>
                  </div>

                  <div className="border-t pt-4 mt-4 space-y-2">
                    <Link to="/profile" onClick={() => setMobileMenuOpen(false)}>
                      <Button variant="ghost" className="w-full justify-start">
                        <User className="h-4 w-4 mr-3" />
                        Profile
                      </Button>
                    </Link>
                    <div className="flex items-center justify-between px-2 py-2">
                      <span className="text-sm font-medium">Theme</span>
                      <ThemeToggle />
                    </div>
                    <Button 
                      variant="ghost" 
                      className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        handleLogout();
                      }}
                    >
                      <LogOut className="h-4 w-4 mr-3" />
                      Log out
                    </Button>
                  </div>
                </nav>
              </SheetContent>
            </Sheet>
          )}
          
          <Link to={user ? (userRole === 'tasker' ? '/browse' : '/home') : '/login'} className="flex items-center w-36 justify-start">
            {headerTitle ? (
              <h1 className="text-lg font-semibold text-primary-foreground whitespace-nowrap">{headerTitle}</h1>
            ) : (
              <img src={taskigateWordmark} alt="Taskigate" className="h-5" />
            )}
          </Link>
        </div>
        
        <div className="flex items-center gap-2">
          {user ? (
            <>
              <ThemeToggle />
              <NotificationsDropdown />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full min-w-[2rem]">
                    <Avatar className="h-8 w-8 cursor-pointer">
                      {userProfile?.avatar_url ? (
                        <AvatarImage src={userProfile.avatar_url} alt={userName} />
                      ) : (
                        <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                          {userInitials}
                        </AvatarFallback>
                      )}
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 bg-background border z-50">
                  <DropdownMenuLabel>
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{userName}</p>
                      <p className="text-xs leading-none text-muted-foreground">
                        {user?.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate('/profile')} className="cursor-pointer">
                    <User className="mr-2 h-4 w-4" />
                    <span>Profile</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/my-office?tab=settings')} className="cursor-pointer">
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Settings</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    onClick={handleLogout} 
                    className="cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <Link to="/login">
              <Button variant="ghost" className="text-primary-foreground hover:bg-primary-foreground/10">
                Log in
              </Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};

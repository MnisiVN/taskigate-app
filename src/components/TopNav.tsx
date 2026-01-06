import { Bell, Search, LucideIcon } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

interface TopNavProps {
  userName?: string;
  userAvatar?: string;
  leftIcon?: LucideIcon;
  rightIcon?: LucideIcon;
}

export const TopNav = ({ 
  userName = "User", 
  userAvatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${userName}`,
  leftIcon: LeftIcon,
  rightIcon: RightIcon
}: TopNavProps) => {
  return (
    <header className="sticky top-0 z-40 w-full bg-primary text-primary-foreground">
      <div className="max-w-lg mx-auto px-4 h-[60px]">
        <div className="flex items-center justify-between gap-3 h-full">
          {/* Left Icon or Avatar */}
          {LeftIcon ? (
            <Button variant="ghost" size="icon" className="rounded-full w-auto h-auto p-0">
              <LeftIcon className="w-5 h-5" />
            </Button>
          ) : (
            <Avatar className="w-10 h-10 rounded-2xl">
              <AvatarImage src={userAvatar} alt={userName} />
              <AvatarFallback className="bg-gradient-primary text-primary-foreground rounded-2xl text-sm">
                {userName.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          )}

          {/* Search Bar */}
          <div className="flex-1 relative">
            <div className="flex items-center gap-2 bg-primary-foreground/20 border border-primary-foreground/30 px-3 py-2 rounded-full">
              <Search className="w-4 h-4 text-primary-foreground/70 flex-shrink-0" />
              <input
                type="text"
                placeholder="Search for electricians…"
                className="w-full bg-transparent border-0 text-xs text-primary-foreground focus:outline-none placeholder:text-primary-foreground/70"
              />
            </div>
          </div>

          {/* Right Icon or Notification Bell */}
          {RightIcon ? (
            <Button variant="ghost" size="icon" className="rounded-full w-auto h-auto p-0">
              <RightIcon className="w-5 h-5" />
            </Button>
          ) : (
            <Button variant="ghost" size="icon" className="relative rounded-full w-auto h-auto p-0">
              <Bell className="w-5 h-5" />
              <span className="absolute top-[-2px] right-[-2px] w-2.5 h-2.5 bg-accent rounded-full"></span>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
};

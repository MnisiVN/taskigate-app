import { Bell, Search } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

interface TopNavProps {
  userName?: string;
  userAvatar?: string;
}

export const TopNav = ({ userName = "User", userAvatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${userName}` }: TopNavProps) => {
  return (
    <header className="sticky top-0 z-40 w-full bg-background border-b border-border">
      <div className="max-w-lg mx-auto px-8 h-[120px]">
        <div className="flex items-center justify-between gap-6 h-full">
          {/* Avatar */}
          <Avatar className="w-[72px] h-[72px] rounded-[28px]">
            <AvatarImage src={userAvatar} alt={userName} />
            <AvatarFallback className="bg-gradient-primary text-white rounded-[28px]">
              {userName.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>

          {/* Search Bar */}
          <div className="flex-1 relative">
            <div className="flex items-center gap-4 bg-input border border-border px-5 py-4 rounded-[28px]">
              <Search className="w-6 h-6 text-foreground flex-shrink-0" />
              <input
                type="text"
                placeholder="Search for electricians, cleaners…"
                className="w-full bg-transparent border-0 text-sm text-muted-foreground focus:outline-none placeholder:text-muted-foreground"
              />
            </div>
          </div>

          {/* Notification Bell */}
          <Button variant="ghost" size="icon" className="relative rounded-full w-auto h-auto p-0">
            <Bell className="w-6 h-6" />
            <span className="absolute top-[-4px] right-[-4px] w-4 h-4 bg-accent rounded-full"></span>
          </Button>
        </div>
      </div>
    </header>
  );
};

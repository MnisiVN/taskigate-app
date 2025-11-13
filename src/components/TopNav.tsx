import { Bell, Search } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

interface TopNavProps {
  userName?: string;
  userAvatar?: string;
}

export const TopNav = ({ userName = "User", userAvatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${userName}` }: TopNavProps) => {
  return (
    <header className="sticky top-0 z-40 w-full bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border/50">
      <div className="max-w-lg mx-auto px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          {/* Avatar */}
          <Avatar className="w-10 h-10 border-2 border-primary/20">
            <AvatarImage src={userAvatar} alt={userName} />
            <AvatarFallback className="bg-gradient-primary text-white">
              {userName.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>

          {/* Search Bar */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search tasks or taskers..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-muted/50 border border-border/50 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-smooth"
            />
          </div>

          {/* Notification Bell */}
          <Button variant="ghost" size="icon" className="relative rounded-full">
            <Bell className="w-5 h-5" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-coral rounded-full"></span>
          </Button>
        </div>
      </div>
    </header>
  );
};

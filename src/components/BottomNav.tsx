import { Home, Compass, ClipboardList, MessageCircle, User } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { cn } from "@/lib/utils";

const navItems = [
  { to: "/", icon: Home, label: "Home" },
  { to: "/discover", icon: Compass, label: "Discover" },
  { to: "/my-tasks", icon: ClipboardList, label: "My Tasks" },
  { to: "/messages", icon: MessageCircle, label: "Messages" },
  { to: "/profile", icon: User, label: "Profile" },
];

export const BottomNav = () => {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 h-14 bg-background dark:bg-card border-t border-border lg:hidden">
      <div className="max-w-lg md:max-w-3xl mx-auto h-full flex items-center justify-around">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className="flex flex-col items-center justify-center gap-0.5 py-1.5 transition-all duration-200 min-w-[56px]"
          >
            {({ isActive }) => (
              <div className="relative flex flex-col items-center justify-center h-full">
                {isActive && (
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-10 h-0.5 bg-primary dark:bg-teal-400 rounded-b-full" />
                )}
                <item.icon className={cn(
                  "w-6 h-6 transition-all duration-200",
                  isActive ? "text-primary dark:text-teal-400" : "text-muted-foreground"
                )} />
                <span className={cn(
                  "text-[10px] font-medium transition-all duration-200",
                  isActive ? "text-primary dark:text-teal-400" : "text-muted-foreground"
                )}>
                  {item.label}
                </span>
              </div>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
};

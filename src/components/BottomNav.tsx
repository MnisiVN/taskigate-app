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
    <nav className="fixed bottom-0 left-0 right-0 z-50 h-[72px] bg-background dark:bg-card border-t border-border md:h-16 lg:hidden">
      <div className="max-w-lg md:max-w-3xl mx-auto h-full flex items-center justify-around px-2">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className="flex flex-col items-center justify-center gap-1 py-2 transition-all duration-200 min-w-[60px] md:min-w-[80px]"
          >
            {({ isActive }) => (
              <>
                <item.icon className={cn(
                  "w-[22px] h-[22px] md:w-5 md:h-5 transition-all duration-200",
                  isActive ? "text-primary dark:text-teal-400" : "text-muted-foreground"
                )} />
                <span className={cn(
                  "text-[11px] md:text-xs font-medium transition-all duration-200",
                  isActive ? "text-primary dark:text-teal-400" : "text-muted-foreground"
                )}>
                  {item.label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
};

import { Home, Compass, ClipboardList, MessageCircle, User } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { cn } from "@/lib/utils";

const navItems = [
  { to: "/", icon: Home, label: "Home" },
  { to: "/explore", icon: Compass, label: "Explore" },
  { to: "/my-tasks", icon: ClipboardList, label: "My Tasks" },
  { to: "/messages", icon: MessageCircle, label: "Messages" },
  { to: "/profile", icon: User, label: "Profile" },
];

export const BottomNav = () => {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 h-16 bg-background border-t border-border/50 shadow-lg">
      <div className="max-w-lg mx-auto px-4 h-full flex items-center">
        <div className="grid grid-cols-5 gap-2 w-full">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className="flex flex-col items-center justify-center gap-0.5 py-2 transition-all duration-200"
            >
              {({ isActive }) => (
                <>
                  <item.icon className={cn(
                    "w-6 h-6 transition-all duration-200",
                    isActive ? "text-foreground" : "text-muted-foreground"
                  )} />
                  <span className={cn(
                    "text-[10px] font-medium transition-all duration-200",
                    isActive ? "text-foreground" : "text-muted-foreground"
                  )}>
                    {item.label}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </div>
    </nav>
  );
};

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
    <nav className="fixed bottom-0 left-0 right-0 z-50 h-16 bg-background/70 backdrop-blur-xl border-t border-border">
      <div className="max-w-lg mx-auto px-2 py-2 h-full flex items-center">
        <div className="grid grid-cols-5 gap-1 w-full">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={cn(
                "flex flex-col items-center justify-center gap-1 transition-smooth",
                "text-muted-foreground"
              )}
              activeClassName="text-accent-foreground"
            >
              {({ isActive }) => (
                <>
                  <item.icon className="w-5 h-5" />
                  <span className="text-[10px]">{item.label}</span>
                  {isActive && (
                    <div className="w-8 h-1 bg-accent rounded-full" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </div>
    </nav>
  );
};

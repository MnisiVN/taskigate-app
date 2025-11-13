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
    <nav className="fixed bottom-0 left-0 right-0 z-50 h-[112px] bg-background/70 backdrop-blur-xl border-t border-border">
      <div className="max-w-lg mx-auto px-6 py-3 h-full flex items-center">
        <div className="grid grid-cols-5 gap-2 w-full">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={cn(
                "flex flex-col items-center justify-center gap-1.5 transition-smooth",
                "text-muted-foreground"
              )}
              activeClassName="text-accent-foreground"
            >
              {({ isActive }) => (
                <>
                  <item.icon className="w-6 h-6" />
                  <span className="text-sm">{item.label}</span>
                  {isActive && (
                    <div className="w-16 h-1.5 bg-accent rounded-full mt-0.5" />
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

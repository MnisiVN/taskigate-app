import { Home, Compass, ClipboardList, MessageCircle, User } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { cn } from "@/lib/utils";
import { useScrollDirection } from "@/hooks/useScrollDirection";

const navItems = [
  { to: "/", icon: Home, label: "Home" },
  { to: "/discover", icon: Compass, label: "Discover" },
  { to: "/my-tasks", icon: ClipboardList, label: "My Tasks" },
  { to: "/messages", icon: MessageCircle, label: "Messages" },
  { to: "/profile", icon: User, label: "Profile" },
];

interface BottomNavProps {
  visible?: boolean;
}

export const BottomNav = ({ visible }: BottomNavProps) => {
  const scrollVisible = useScrollDirection();
  const isVisible = visible !== undefined ? visible : scrollVisible;

  return (
    <nav className={cn(
      "fixed bottom-0 left-0 right-0 z-50 h-16 bg-background dark:bg-card border-t border-border lg:hidden transition-transform duration-300",
      isVisible ? "translate-y-0" : "translate-y-full"
    )}>
      <div className="max-w-lg md:max-w-3xl mx-auto h-full grid grid-cols-5">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className="relative flex flex-col items-center justify-end pb-2 gap-0 h-full"
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <div className="absolute top-0 left-0 right-0 h-0.5 bg-primary dark:bg-teal-400" />
                )}
                <item.icon className={cn(
                  "w-6 h-6 -mb-0.5",
                  isActive ? "text-primary dark:text-teal-400" : "text-muted-foreground"
                )} />
                <span className={cn(
                  "text-[10px] font-medium",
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

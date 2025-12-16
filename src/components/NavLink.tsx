import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useNavLinkPreload } from "@/hooks/useRoutePreload";

interface NavLinkProps {
  to: string;
  children: React.ReactNode | ((props: { isActive: boolean }) => React.ReactNode);
  className?: string;
  activeClassName?: string;
}

export const NavLink = ({ to, children, className, activeClassName }: NavLinkProps) => {
  const location = useLocation();
  const isActive = location.pathname === to;
  const preloadHandlers = useNavLinkPreload(to);

  return (
    <Link
      to={to}
      className={cn(
        className,
        isActive && activeClassName
      )}
      {...preloadHandlers}
    >
      {typeof children === "function" ? children({ isActive }) : children}
    </Link>
  );
};

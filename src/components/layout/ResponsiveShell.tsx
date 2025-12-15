import { ReactNode } from "react";
import { BottomNav } from "@/components/BottomNav";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { useAuth } from "@/contexts/AuthContext";

interface ResponsiveShellProps {
  children: ReactNode;
  hideBottomNav?: boolean;
  className?: string;
}

export const ResponsiveShell = ({ children, hideBottomNav = false, className = "" }: ResponsiveShellProps) => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background flex w-full">
      {/* Desktop Sidebar - Only show for authenticated users */}
      {user && <SidebarNav />}
      
      {/* Main Content Area */}
      <main className={`flex-1 w-full lg:pl-64 ${className}`}>
        <div className="min-h-screen">
          {children}
        </div>
      </main>

      {/* Mobile/Tablet Bottom Navigation - Hidden on desktop and when explicitly hidden */}
      {user && !hideBottomNav && <BottomNav />}
    </div>
  );
};

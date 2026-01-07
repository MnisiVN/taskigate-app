import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { LayoutDashboard, Users, FileCheck, AlertTriangle, ClipboardList, Scale, FileEdit, FileText, Wallet, CreditCard, Gift, FolderTree, Layers, DollarSign, Bell, Star, Settings, ScrollText, BarChart3, ChevronDown, ChevronRight, Shield, LogOut, Webhook, RefreshCw, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
interface NavItem {
  to: string;
  icon: React.ElementType;
  label: string;
}
interface NavSection {
  title: string;
  icon: React.ElementType;
  items: NavItem[];
}
const navSections: NavSection[] = [{
  title: 'Users',
  icon: Users,
  items: [{
    to: '/admin/users',
    icon: Users,
    label: 'All Users'
  }, {
    to: '/admin/users/kyc',
    icon: FileCheck,
    label: 'KYC Verification'
  }, {
    to: '/admin/users/strikes',
    icon: AlertTriangle,
    label: 'Strikes'
  }]
}, {
  title: 'Tasks',
  icon: ClipboardList,
  items: [{
    to: '/admin/tasks',
    icon: ClipboardList,
    label: 'All Tasks'
  }, {
  to: '/admin/tasks/bids',
    icon: FileEdit,
    label: 'Task Bids'
}, {
    to: '/admin/tasks/escalations',
    icon: AlertTriangle,
    label: 'Task Escalations'
  }, {
    to: '/admin/tasks/disputes',
    icon: Scale,
    label: 'Task Disputes'
  }, {
    to: '/admin/tasks/issues',
    icon: AlertTriangle,
    label: 'Task Issues'
  }, {
    to: '/admin/tasks/templates',
    icon: FileText,
    label: 'Task Templates'
  }]
}, {
  title: 'Finance',
  icon: Wallet,
  items: [{
    to: '/admin/finance/platform',
    icon: Wallet,
    label: 'Platform Finance'
  }, {
    to: '/admin/finance/escrows',
    icon: CreditCard,
    label: 'Escrows'
  }, {
    to: '/admin/finance/wallets',
    icon: Wallet,
    label: 'User Wallets'
  }, {
    to: '/admin/finance/reconciliation',
    icon: RefreshCw,
    label: 'Reconciliation'
  }, {
    to: '/admin/finance/referrals',
    icon: Gift,
    label: 'Referrals'
  }]
}, {
  title: 'Catalog',
  icon: FolderTree,
  items: [{
    to: '/admin/catalog/categories',
    icon: FolderTree,
    label: 'Categories'
  }, {
    to: '/admin/catalog/subcategories',
    icon: Layers,
    label: 'Subcategories'
  }, {
    to: '/admin/catalog/price-hints',
    icon: DollarSign,
    label: 'Price Hints'
  }]
}, {
  title: 'Content',
  icon: Bell,
  items: [{
    to: '/admin/content/notifications',
    icon: Bell,
    label: 'Notifications'
  }, {
    to: '/admin/content/reviews',
    icon: Star,
    label: 'Reviews'
  }]
}, {
  title: 'System',
  icon: Settings,
  items: [{
    to: '/admin/settings',
    icon: Settings,
    label: 'Platform Settings'
  }, {
    to: '/admin/settings/audit',
    icon: ScrollText,
    label: 'Audit Log'
  }, {
    to: '/admin/system/webhooks',
    icon: Webhook,
    label: 'Webhook Inbox'
  }, {
    to: '/admin/system/jobs',
    icon: Clock,
    label: 'Scheduled Jobs'
  }]
}];
export const AdminSidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    signOut
  } = useAuth();
  const [openSection, setOpenSection] = useState<string | null>(null);
  const toggleSection = (title: string) => {
    setOpenSection(prev => prev === title ? null : title);
  };
  const isActive = (path: string) => location.pathname === path;
  const isSectionActive = (section: NavSection) => section.items.some(item => location.pathname.startsWith(item.to));
  const handleLogout = async () => {
    await signOut();
    navigate('/auth');
  };
  return <aside className="w-64 bg-muted/30 border-r border-border flex flex-col h-screen sticky top-0">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center gap-2">
          
          <div>
            <h1 className="font-bold text-lg text-foreground">Admin Panel</h1>
            <p className="text-xs text-muted-foreground">Dashboard</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {/* Dashboard Link */}
        <NavLink to="/admin" end className={({
        isActive
      }) => cn('flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors', isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
          <LayoutDashboard className="w-4 h-4" />
          Overview
        </NavLink>

        <div className="h-px bg-muted-foreground/10 my-2" />

        {/* Analytics Link */}
        <NavLink to="/admin/analytics" className={({
        isActive
      }) => cn('flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors', isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
          <BarChart3 className="w-4 h-4" />
          Analytics
        </NavLink>

        <div className="h-px bg-muted-foreground/10 my-2" />

        {/* Collapsible Sections */}
        {navSections.map(section => {
          const isOpen = openSection === section.title || (openSection === null && isSectionActive(section));
          return (
            <Collapsible key={section.title} open={isOpen} onOpenChange={() => toggleSection(section.title)}>
              <CollapsibleTrigger asChild>
                <button className={cn('w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors', isSectionActive(section) ? 'text-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
                  <div className="flex items-center gap-3">
                    <section.icon className="w-4 h-4" />
                    {section.title}
                  </div>
                  {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </button>
              </CollapsibleTrigger>
            <CollapsibleContent className="pl-4 mt-1 space-y-1">
              {section.items.map(item => <NavLink key={item.to} to={item.to} end className={({
            isActive
          }) => cn('flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors', isActive ? 'bg-primary/10 text-primary font-medium' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </NavLink>)}
            </CollapsibleContent>
          </Collapsible>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-border">
        <Button variant="ghost" className="w-full justify-start text-muted-foreground hover:text-foreground hover:bg-muted" onClick={handleLogout}>
          <LogOut className="w-4 h-4 mr-2" />
          Sign Out
        </Button>
      </div>
    </aside>;
};
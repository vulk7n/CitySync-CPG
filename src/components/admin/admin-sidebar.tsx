"use client";

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { UserRole, hasPermission, isAdmin } from '@/lib/types/user-roles';
import {
  LayoutDashboard,
  Users,
  FileText,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  Ticket,
  UserCog,
  Activity
} from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AdminSidebarProps {
  userRole: UserRole | null;
}

interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  requiredPermission?: keyof typeof import('@/lib/types/user-roles').ROLE_PERMISSIONS.admin;
  adminOnly?: boolean;
}

const navigation: NavItem[] = [
  {
    name: 'Dashboard',
    href: '/admin',
    icon: LayoutDashboard,
  },
  {
    name: 'Tickets',
    href: '/admin/tickets',
    icon: Ticket,
  },
  {
    name: 'User Management',
    href: '/admin/users',
    icon: Users,
    requiredPermission: 'canManageUsers',
    adminOnly: true,
  },
  {
    name: 'Analytics',
    href: '/admin/analytics',
    icon: BarChart3,
  },
  {
    name: 'System Settings',
    href: '/admin/settings',
    icon: Settings,
    adminOnly: true,
  },
];

export function AdminSidebar({ userRole }: AdminSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();

  const visibleNavigation = navigation.filter(item => {
    if (item.adminOnly && !isAdmin(userRole)) {
      return false;
    }
    if (item.requiredPermission && !hasPermission(userRole, item.requiredPermission)) {
      return false;
    }
    return true;
  });

  return (
    <div className={cn(
      "bg-card border-r border-border transition-all duration-300 h-[calc(100vh-64px)]",
      collapsed ? "w-16" : "w-64"
    )}>
      {/* Toggle Button */}
      <div className="p-4 border-b border-border">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setCollapsed(!collapsed)}
          className="w-full justify-center"
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* Navigation */}
      <nav className="p-4 space-y-2">
        {visibleNavigation.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted",
                collapsed && "justify-center px-2"
              )}
            >
              <Icon className={cn("h-5 w-5", !collapsed && "mr-3")} />
              {!collapsed && item.name}
            </Link>
          );
        })}
      </nav>

    </div>
  );
}
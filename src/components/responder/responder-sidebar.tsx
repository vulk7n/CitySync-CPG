"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { 
  LayoutDashboard, 
  Clipboard,
  ClipboardCheck,
  BarChart3,
  Settings,
  User,
  MapPin,
  Clock,
  AlertTriangle
} from 'lucide-react';

const sidebarItems = [
  {
    title: "Dashboard",
    href: "/responder",
    icon: LayoutDashboard,
    description: "Overview and quick stats"
  },
  {
    title: "My Tickets",
    href: "/responder/tickets",
    icon: Clipboard,
    description: "Assigned tickets and tasks"
  },
  {
    title: "Available Tickets",
    href: "/responder/available",
    icon: AlertTriangle,
    description: "Unassigned tickets in your area"
  },
  {
    title: "Completed Work",
    href: "/responder/completed",
    icon: ClipboardCheck,
    description: "Resolved and closed tickets"
  },
  {
    title: "Performance",
    href: "/responder/stats",
    icon: BarChart3,
    description: "Your performance metrics"
  },
  {
    title: "Field Map",
    href: "/responder/map",
    icon: MapPin,
    description: "Ticket locations and routing"
  },
  {
    title: "Schedule",
    href: "/responder/schedule",
    icon: Clock,
    description: "Work schedule and availability"
  },
  {
    title: "Profile",
    href: "/responder/profile",
    icon: User,
    description: "Personal and work information"
  },
  {
    title: "Settings",
    href: "/responder/settings",
    icon: Settings,
    description: "Preferences and notifications"
  }
];

interface ResponderSidebarProps {
  className?: string;
}

export function ResponderSidebar({ className }: ResponderSidebarProps) {
  const pathname = usePathname();

  return (
    <div className={cn("flex flex-col w-64 bg-card border-r", className)}>
      <div className="p-6">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
            <span className="text-green-600 text-sm font-bold">R</span>
          </div>
          <div>
            <h2 className="text-lg font-semibold">Responder Portal</h2>
            <p className="text-xs text-muted-foreground">Field Operations</p>
          </div>
        </div>
      </div>
      
      <nav className="flex-1 px-4 pb-4">
        <div className="space-y-1">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || 
                           (item.href !== "/responder" && pathname.startsWith(item.href));
            
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors group",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}
              >
                <Icon className="w-4 h-4" />
                <div className="flex-1">
                  <div className="font-medium">{item.title}</div>
                  <div className={cn(
                    "text-xs opacity-70",
                    isActive ? "text-primary-foreground/70" : "text-muted-foreground"
                  )}>
                    {item.description}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </nav>
      
      <div className="p-4 border-t">
        <div className="text-xs text-muted-foreground text-center">
          CitySync Responder v1.0
        </div>
      </div>
    </div>
  );
}
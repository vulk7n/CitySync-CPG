"use client";

import { useState, useEffect } from 'react';
import { Bell, Search, Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { account } from '@/lib/appwrite';
import { getRoleFromPrefs } from '@/lib/types/user-roles';

interface ResponderHeaderProps {
  onMenuToggle?: () => void;
  showMenuButton?: boolean;
}

interface ResponderUser {
  name: string;
  email: string;
  department?: string;
  employeeId?: string;
  status: 'available' | 'busy' | 'offline';
  notifications: number;
}

export function ResponderHeader({ onMenuToggle, showMenuButton }: ResponderHeaderProps) {
  const [user, setUser] = useState<ResponderUser | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const currentUser = await account.get();
        const role = getRoleFromPrefs(currentUser.prefs);
        
        setUser({
          name: currentUser.name,
          email: currentUser.email,
          department: currentUser.prefs.department || 'General',
          employeeId: currentUser.prefs.employeeId || 'N/A',
          status: 'available', // This could come from user prefs or a separate status API
          notifications: 3 // This would come from a notifications API
        });
      } catch (error) {
        console.error('Error fetching user:', error);
      }
    };

    fetchUser();
  }, []);

  const getStatusBadge = (status: ResponderUser['status']) => {
    switch (status) {
      case 'available':
        return <Badge className="bg-green-100 text-green-700 border-green-200">Available</Badge>;
      case 'busy':
        return <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200">Busy</Badge>;
      case 'offline':
        return <Badge className="bg-gray-100 text-gray-700 border-gray-200">Offline</Badge>;
      default:
        return <Badge variant="secondary">Unknown</Badge>;
    }
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {showMenuButton && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onMenuToggle}
              className="lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </Button>
          )}
          
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search tickets, locations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2 w-80"
            />
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Status Badge */}
          {user && getStatusBadge(user.status)}
          
          {/* Notifications */}
          <Button variant="ghost" size="icon" className="relative">
            <Bell className="h-5 w-5" />
            {user && user.notifications > 0 && (
              <Badge 
                className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs bg-red-500"
              >
                {user.notifications}
              </Badge>
            )}
          </Button>

          {/* User Menu */}
          {user && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-10 w-auto p-2">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-green-100 text-green-700">
                        {getInitials(user.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="text-left">
                      <div className="text-sm font-medium">{user.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {user.department} • ID: {user.employeeId}
                      </div>
                    </div>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{user.name}</p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {user.email}
                    </p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {user.department} Department
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <a href="/responder/profile" className="w-full">Profile & Settings</a>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <a href="/responder/schedule" className="w-full">Work Schedule</a>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <a href="/dashboard" className="w-full">Public Dashboard</a>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  className="text-red-600 focus:text-red-600"
                  onClick={() => {
                    // Handle logout
                    account.deleteSession('current').then(() => {
                      window.location.href = '/';
                    });
                  }}
                >
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </header>
  );
}
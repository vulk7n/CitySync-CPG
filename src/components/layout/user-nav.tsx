

"use client"

import Link from "next/link"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useState, useEffect } from "react"
import { account, storage } from "@/lib/appwrite"
import { useRouter } from "next/navigation"
import { Models } from "appwrite"
import { canAccessAdminArea, getRoleFromPrefs, UserRole } from '@/lib/types/user-roles'
import { Shield } from 'lucide-react'

type User = {
  name: string;
  email: string;
  prefs: Models.Preferences & { avatarId?: string };
  role?: UserRole;
};

export function UserNav() {
  const [user, setUser] = useState<User | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [hasAdminAccess, setHasAdminAccess] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const currentUser = await account.get();
        const role = getRoleFromPrefs(currentUser.prefs);
        
        setUser({ 
          name: currentUser.name, 
          email: currentUser.email, 
          prefs: currentUser.prefs,
          role 
        });
        
        setHasAdminAccess(canAccessAdminArea(role));

        if (currentUser.prefs.avatarId) {
          const url = storage.getFilePreview('user-avatars', currentUser.prefs.avatarId);
          setAvatarUrl(url.toString());
        }

      } catch (e) {
        // Not logged in
        setUser(null);
        setHasAdminAccess(false);
      }
    };
    fetchUser();
  }, []);

  const handleLogout = async () => {
    try {
      await account.deleteSession('current');
      router.push('/');
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const getInitials = (name: string | undefined | null) => {
    if (!name) return '??';
    const names = name.split(' ');
    if (names.length > 1) {
      return names[0][0] + names[names.length - 1][0];
    }
    return name.substring(0, 2).toUpperCase();
  };

  if (!user) {
    return (
        <Button variant="ghost" asChild>
            <Link href="/login">Login</Link>
        </Button>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-8 w-8 rounded-full">
          <Avatar className="h-8 w-8">
            {avatarUrl && <AvatarImage src={avatarUrl} alt={user.name} />}
            <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="end" forceMount>
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none">{user.name || "New User"}</p>
            <p className="text-xs leading-none text-muted-foreground">
              {user.email}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem>
            <Link href="/dashboard/profile" className="flex items-center w-full">
              Profile
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <Link href="/dashboard/settings" className="flex items-center w-full">
              Settings
            </Link>
          </DropdownMenuItem>
          {(user?.role === 'responder' || hasAdminAccess) && (
            <>
              <DropdownMenuSeparator />
              {user?.role === 'responder' && (
                <DropdownMenuItem>
                  <Link href="/responder" className="flex items-center w-full gap-2">
                    <Shield className="h-4 w-4" />
                    Responder Portal
                  </Link>
                </DropdownMenuItem>
              )}
              {hasAdminAccess && (
                <DropdownMenuItem>
                  <Link href="/admin" className="flex items-center w-full gap-2">
                    <Shield className="h-4 w-4" />
                    Admin Panel
                  </Link>
                </DropdownMenuItem>
              )}
            </>
          )}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleLogout}>
            Logout
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

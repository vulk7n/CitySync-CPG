"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { account } from '@/lib/appwrite';
import { getRoleFromPrefs, UserRole } from '@/lib/types/user-roles';

export default function ResponderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const checkAccess = async () => {
      try {
        const user = await account.get();
        const role = getRoleFromPrefs(user.prefs);
        
        if (role === 'responder' || role === 'admin') {
          setAuthorized(true);
        } else {
          router.push('/dashboard');
          return;
        }
      } catch (error) {
        router.push('/login');
        return;
      } finally {
        setLoading(false);
      }
    };

    checkAccess();
  }, [router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!authorized) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {children}
    </div>
  );
}
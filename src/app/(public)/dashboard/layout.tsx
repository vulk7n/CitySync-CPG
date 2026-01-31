"use client";

import { useState, useEffect } from 'react';
import { Header } from "@/components/layout/header";
import { account } from '@/lib/appwrite';
import { canAccessAdminArea, getRoleFromPrefs, UserRole } from '@/lib/types/user-roles';

export default function PublicDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUserRole = async () => {
      try {
        const user = await account.get();
        const role = getRoleFromPrefs(user.prefs);
        setUserRole(role);
      } catch (error) {
        console.error('Error fetching user role:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserRole();
  }, []);

  const baseNavLinks = [
    { href: "/dashboard", label: "My Reports" },
    { href: "/dashboard/report", label: "New Report" },
    { href: "/dashboard/community", label: "Community" },
    { href: "/dashboard/shop", label: "Shop" },
  ];

  // Add role-specific links
  let navLinks = [...baseNavLinks];

  if (!loading) {
    if (userRole === 'responder') {
      navLinks.push({ href: "/responder", label: "Responder Portal" });
    }
    if (canAccessAdminArea(userRole)) {
      navLinks.push({ href: "/admin", label: "Admin Panel" });
    }
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-black overflow-hidden">
      {/* Animated Background Orbs - matching landing page */}
      <div aria-hidden="true" className="fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute top-[-10%] right-[-5%] w-[40%] h-[40%] rounded-full bg-gradient-to-br from-primary/30 via-primary/15 to-transparent blur-[100px] animate-pulse" style={{ animationDuration: '5s' }}></div>
        <div className="absolute bottom-[-10%] left-[-5%] w-[35%] h-[35%] rounded-full bg-gradient-to-tl from-orange-500/20 via-amber-500/10 to-transparent blur-[80px] animate-pulse" style={{ animationDuration: '7s', animationDelay: '2s' }}></div>
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:50px_50px]"></div>
      </div>

      <Header navLinks={navLinks} />
      <main className="flex flex-1 flex-col gap-4 sm:gap-6 md:gap-8 p-4 sm:p-6 md:p-8 pt-20 sm:pt-24 md:pt-28 overflow-hidden">
        {children}
      </main>
    </div>
  );
}

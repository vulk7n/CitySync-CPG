"use client"

import { Button } from '@/components/ui/button';
import { BarChart2, Users, CheckCircle, ClipboardList, AlertTriangle, Loader2 } from 'lucide-react';
import Link from 'next/link';
import AnimatedCounter from '@/components/landing/animated-counter';
import AnimatedFlow from '@/components/landing/animated-flow';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { account } from '@/lib/appwrite';
import { Models } from 'appwrite';

type Role = "public" | "admin" | "responder";

export default function Home() {
  // TODO: Replace with dynamic data fetching if required for live stats on landing.
  // For now, using static values to avoid breaking the build after moving tickets to the DB.
  const totalReports = 1247;
  const resolvedReports = 892;
  const openReports = 355;

  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  const handleDemoLogin = async () => {
    setLoading(true);

    // Demo credentials
    const demoEmail = "shubham07x383@gmail.com";
    const demoPassword = "12341234";

    try {
      console.log('Starting demo login process...');

      // Clear any existing session first
      try {
        await account.deleteSession('current');
      } catch (err) {
        // Ignore if no session exists
      }

      // Create session
      await account.createEmailPasswordSession(demoEmail, demoPassword);

      // Ensure demo user has prefs
      try {
        await account.updatePrefs({
          pincode: '560024',
          city: 'Bangalore',
          onboardingComplete: true,
          onboardingStep: 4
        });
      } catch (err) {
        console.warn("Failed to update demo prefs", err);
      }

      // Get user info to check role
      const user = await account.get();
      const userRole = (user.prefs as Models.Preferences & { role?: Role })?.role || 'public';

      // Check permissions
      let redirectUrl = '/dashboard';
      if (userRole === 'admin') redirectUrl = '/admin';
      else if (userRole === 'responder') redirectUrl = '/responder';

      toast({ title: "Logged In as Demo User!", description: "Welcome to the demo." });

      // Redirect
      window.location.href = redirectUrl;

    } catch (err: any) {
      console.error('Demo login error:', err);
      toast({
        title: "Demo login failed",
        description: err.message || "Something went wrong.",
        variant: "destructive",
      });
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-dvh bg-background overflow-hidden">
      {/* Animated Background with Multiple Gradient Orbs */}
      <div aria-hidden="true" className="fixed inset-0 -z-10 overflow-hidden">
        {/* Primary gradient orb */}
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] rounded-full bg-gradient-to-br from-primary/40 via-primary/20 to-transparent blur-[120px] animate-pulse" style={{ animationDuration: '4s' }}></div>
        {/* Secondary accent orb */}
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-gradient-to-tl from-orange-500/30 via-amber-500/20 to-transparent blur-[100px] animate-pulse" style={{ animationDuration: '6s', animationDelay: '2s' }}></div>
        {/* Tertiary floating orb */}
        <div className="absolute top-[40%] right-[20%] w-[30%] h-[30%] rounded-full bg-gradient-to-br from-primary/20 to-orange-400/20 blur-[80px] animate-bounce" style={{ animationDuration: '8s' }}></div>
        {/* Grid overlay for texture */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff08_1px,transparent_1px),linear-gradient(to_bottom,#ffffff08_1px,transparent_1px)] bg-[size:60px_60px]"></div>
      </div>

      {/* Header with Glass Effect */}
      <header className="fixed top-2 sm:top-3 md:top-4 inset-x-2 sm:inset-x-4 md:inset-x-6 z-50 max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center bg-background/40 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl shadow-black/20">
        <Link
          href="#"
          className="flex items-center justify-center group"
          prefetch={false}
        >
          <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg bg-gradient-to-br from-primary to-orange-500 flex items-center justify-center shadow-lg shadow-primary/30 group-hover:shadow-primary/50 transition-shadow">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-white"
            >
              <path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
              <path d="M12 20h-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
              <path d="M12 20h4a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2" />
              <path d="M12 12h8" />
              <path d="M12 8h8" />
              <path d="M12 16h8" />
            </svg>
          </div>
          <span className="ml-2.5 text-lg sm:text-xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">CitySync</span>
        </Link>

        <nav className="ml-auto flex gap-2 sm:gap-3">
          <Button variant="ghost" size="sm" asChild className="text-sm hover:bg-white/10">
            <Link href="/login" prefetch={false}>
              Login
            </Link>
          </Button>
          <Button size="sm" asChild className="bg-gradient-to-r from-primary to-orange-500 hover:from-primary/90 hover:to-orange-500/90 shadow-lg shadow-primary/30 hover:shadow-primary/50 transition-all">
            <Link href="/register" prefetch={false}>
              Sign Up
            </Link>
          </Button>
        </nav>
      </header>

      <main className="flex-1">
        {/* Hero Section with Premium Design */}
        <section className="relative w-full min-h-dvh flex items-center justify-center py-24 sm:py-32">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-center space-y-8 text-center animate-in fade-in-0 slide-in-from-bottom-10 duration-700">

              {/* Beta Badge */}
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-primary/20 to-orange-500/20 border border-primary/30 backdrop-blur-sm">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                </span>
                <span className="text-sm font-medium text-primary">Beta Version Live</span>
              </div>

              {/* Main Heading with Gradient */}
              <div className="space-y-4 md:space-y-6">
                <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight leading-tight">
                  <span className="block">Transform Your</span>
                  <span className="block pb-2 bg-gradient-to-r from-primary via-orange-500 to-amber-400 bg-clip-text text-transparent animate-gradient bg-[length:200%_auto]">
                    City Together
                  </span>
                </h1>
                <p className="max-w-2xl mx-auto text-base sm:text-lg md:text-xl text-muted-foreground/90 leading-relaxed">
                  The smart civic engagement platform that connects citizens with local government.
                  Report issues, track progress, and build better communities.
                </p>
              </div>

              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 pt-4">
                <Button size="lg" asChild className="group relative overflow-hidden bg-gradient-to-r from-primary to-orange-500 hover:from-primary/90 hover:to-orange-500/90 text-base px-8 py-6 shadow-2xl shadow-primary/30 hover:shadow-primary/50 transition-all duration-300 hover:scale-105">
                  <Link href="/dashboard/report" prefetch={false} className="flex items-center gap-2">
                    <span>Report an Issue</span>
                    <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                    </svg>
                  </Link>
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="text-base px-8 py-6 border-primary/30 hover:bg-primary/10 hover:border-primary/50 backdrop-blur-sm transition-all duration-300 hover:scale-105"
                  onClick={handleDemoLogin}
                  disabled={loading}
                >
                  {loading ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : null}
                  Try Demo
                </Button>
              </div>

              {/* Trust Indicators */}
              <div className="flex flex-wrap items-center justify-center gap-6 pt-8 text-muted-foreground/60 text-sm">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  <span>Free to use</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  <span>AI-Powered</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  <span>Real-time Updates</span>
                </div>
              </div>
            </div>
          </div>

          {/* Scroll Indicator */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
            <div className="w-6 h-10 rounded-full border-2 border-muted-foreground/30 flex items-start justify-center p-1.5">
              <div className="w-1.5 h-2.5 rounded-full bg-muted-foreground/50 animate-pulse"></div>
            </div>
          </div>
        </section>

        {/* Stats Section with Glassmorphism */}
        <section id="insights" className="w-full py-20 sm:py-24 md:py-32">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-center justify-center space-y-6 text-center">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/30">
                  <BarChart2 className="w-4 h-4 text-green-500" />
                  <span className="text-sm font-medium text-green-500">Live Insights</span>
                </div>
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight">
                  Real-Time <span className="bg-gradient-to-r from-primary to-orange-500 bg-clip-text text-transparent">Impact</span>
                </h2>
                <p className="max-w-xl mx-auto text-muted-foreground/80 text-base sm:text-lg">
                  See how citizen reports are making a difference in the community
                </p>
              </div>
            </div>

            {/* Stats Grid with Glassmorphism Cards */}
            <div className="mt-12 sm:mt-16 md:mt-20 grid grid-cols-1 sm:grid-cols-3 gap-6 md:gap-8 max-w-5xl mx-auto">
              {/* Card 1 - Total Reports */}
              <div className="group relative p-6 md:p-8 rounded-2xl bg-gradient-to-br from-white/5 to-white/[0.02] border border-white/10 backdrop-blur-sm hover:border-primary/50 transition-all duration-300 hover:scale-[1.02] hover:shadow-xl hover:shadow-primary/10">
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="relative flex flex-col items-center gap-4 text-center">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 text-primary">
                    <ClipboardList className="w-6 h-6 md:w-8 md:h-8" />
                  </div>
                  <h3 className="text-4xl md:text-5xl lg:text-6xl font-bold bg-gradient-to-br from-primary to-orange-500 bg-clip-text text-transparent">
                    <AnimatedCounter end={totalReports} />
                  </h3>
                  <p className="text-sm md:text-base font-medium text-muted-foreground">Issues Reported</p>
                </div>
              </div>

              {/* Card 2 - Resolved */}
              <div className="group relative p-6 md:p-8 rounded-2xl bg-gradient-to-br from-white/5 to-white/[0.02] border border-white/10 backdrop-blur-sm hover:border-green-500/50 transition-all duration-300 hover:scale-[1.02] hover:shadow-xl hover:shadow-green-500/10">
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-green-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="relative flex flex-col items-center gap-4 text-center">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-green-500/20 to-green-500/10 text-green-500">
                    <CheckCircle className="w-6 h-6 md:w-8 md:h-8" />
                  </div>
                  <h3 className="text-4xl md:text-5xl lg:text-6xl font-bold bg-gradient-to-br from-green-400 to-emerald-500 bg-clip-text text-transparent">
                    <AnimatedCounter end={resolvedReports} />
                  </h3>
                  <p className="text-sm md:text-base font-medium text-muted-foreground">Issues Resolved</p>
                </div>
              </div>

              {/* Card 3 - Open */}
              <div className="group relative p-6 md:p-8 rounded-2xl bg-gradient-to-br from-white/5 to-white/[0.02] border border-white/10 backdrop-blur-sm hover:border-amber-500/50 transition-all duration-300 hover:scale-[1.02] hover:shadow-xl hover:shadow-amber-500/10">
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-amber-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="relative flex flex-col items-center gap-4 text-center">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-amber-500/20 to-amber-500/10 text-amber-500">
                    <AlertTriangle className="w-6 h-6 md:w-8 md:h-8" />
                  </div>
                  <h3 className="text-4xl md:text-5xl lg:text-6xl font-bold bg-gradient-to-br from-amber-400 to-orange-500 bg-clip-text text-transparent">
                    <AnimatedCounter end={openReports} />
                  </h3>
                  <p className="text-sm md:text-base font-medium text-muted-foreground">Currently Open</p>
                </div>
              </div>

              {/* Demo Note */}
              <p className="mt-6 text-xs text-muted-foreground/60 italic">* Demo numbers for illustration purposes</p>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="w-full py-8 sm:py-12 md:py-16 lg:py-24 xl:py-32 bg-muted/40">
          <div className="container mx-auto px-4 sm:px-6 md:px-8 lg:px-10">
            <div className="flex flex-col items-center justify-center space-y-4 sm:space-y-6 md:space-y-8 text-center">
              <div className="space-y-3 sm:space-y-4 md:space-y-6">
                <div className="inline-block rounded-lg bg-background px-3 py-1.5 text-xs sm:text-sm font-medium shadow-sm">
                  How It Works
                </div>
                <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-bold tracking-tight">
                  A Simple, Transparent Process
                </h2>
                <p className="max-w-[280px] sm:max-w-[400px] md:max-w-[600px] lg:max-w-[900px] mx-auto text-sm sm:text-base md:text-lg lg:text-xl text-muted-foreground leading-relaxed">
                  From reporting to resolution, CitySync streamlines communication between you and your local government.
                </p>
              </div>
              <div className="w-full max-w-sm sm:max-w-2xl md:max-w-3xl lg:max-w-4xl xl:max-w-5xl pt-6 sm:pt-8 md:pt-12">
                <AnimatedFlow />
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="w-full py-8 sm:py-12 md:py-16 lg:py-24 xl:py-32">
          <div className="container mx-auto px-4 sm:px-6 md:px-8 lg:px-10">
            <div className="flex flex-col items-center justify-center space-y-4 sm:space-y-6 md:space-y-8 text-center">
              <div className="space-y-3 sm:space-y-4 md:space-y-6">
                <div className="inline-block rounded-lg bg-muted px-3 py-1.5 text-xs sm:text-sm font-medium">
                  Key Features
                </div>
                <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-bold tracking-tight">
                  Built for Modern Governance
                </h2>
                <p className="max-w-[280px] sm:max-w-[400px] md:max-w-[600px] lg:max-w-[900px] mx-auto text-sm sm:text-base md:text-lg lg:text-xl text-muted-foreground leading-relaxed">
                  Our platform offers a suite of tools designed to streamline
                  civic engagement and public service.
                </p>
              </div>
            </div>

            {/* Features Grid - Mobile First */}
            <div className="mt-8 sm:mt-12 md:mt-16">
              {/* Mobile: Single Column */}
              <div className="grid grid-cols-1 gap-8 sm:hidden max-w-sm mx-auto">
                <div className="flex flex-col items-center gap-4 text-center p-6 rounded-2xl bg-muted/20 fade-in-up" style={{ animationDelay: '0.2s' }}>
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Users className="h-6 w-6" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-base font-bold">Public Issue Reporting</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Citizens can easily report non-emergency issues like potholes
                      or broken streetlights with location data.
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-center gap-4 text-center p-6 rounded-2xl bg-muted/20 fade-in-up" style={{ animationDelay: '0.4s' }}>
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <CheckCircle className="h-6 w-6" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-base font-bold">Ticket Management</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Officials can manage, prioritize, and update the status of
                      reported issues in a centralized system.
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-center gap-4 text-center p-6 rounded-2xl bg-muted/20 fade-in-up" style={{ animationDelay: '0.6s' }}>
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <BarChart2 className="h-6 w-6" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-base font-bold">Analytics Dashboard</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Gain insights from AI-powered analytics to identify trends,
                      allocate resources, and improve services.
                    </p>
                  </div>
                </div>
              </div>

              {/* Tablet & Desktop: Multi-Column Layout */}
              <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 lg:gap-10 xl:gap-12 max-w-4xl lg:max-w-6xl mx-auto">
                <div className="flex flex-col items-center gap-3 md:gap-4 text-center p-4 md:p-6 fade-in-up" style={{ animationDelay: '0.2s' }}>
                  <div className="flex h-12 w-12 md:h-16 md:w-16 lg:h-20 lg:w-20 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Users className="h-6 w-6 md:h-8 md:w-8 lg:h-10 lg:w-10" />
                  </div>
                  <div className="space-y-2 md:space-y-3">
                    <h3 className="text-base md:text-lg lg:text-xl font-bold">Public Issue Reporting</h3>
                    <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
                      Citizens can easily report non-emergency issues like potholes
                      or broken streetlights with location data.
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-center gap-3 md:gap-4 text-center p-4 md:p-6 fade-in-up" style={{ animationDelay: '0.4s' }}>
                  <div className="flex h-12 w-12 md:h-16 md:w-16 lg:h-20 lg:w-20 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <CheckCircle className="h-6 w-6 md:h-8 md:w-8 lg:h-10 lg:w-10" />
                  </div>
                  <div className="space-y-2 md:space-y-3">
                    <h3 className="text-base md:text-lg lg:text-xl font-bold">Ticket Management</h3>
                    <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
                      Officials can manage, prioritize, and update the status of
                      reported issues in a centralized system.
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-center gap-3 md:gap-4 text-center p-4 md:p-6 sm:col-span-2 lg:col-span-1 fade-in-up" style={{ animationDelay: '0.6s' }}>
                  <div className="flex h-12 w-12 md:h-16 md:w-16 lg:h-20 lg:w-20 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <BarChart2 className="h-6 w-6 md:h-8 md:w-8 lg:h-10 lg:w-10" />
                  </div>
                  <div className="space-y-2 md:space-y-3">
                    <h3 className="text-base md:text-lg lg:text-xl font-bold">Analytics Dashboard</h3>
                    <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
                      Gain insights from AI-powered analytics to identify trends,
                      allocate resources, and improve services.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="flex flex-col gap-3 sm:flex-row py-4 sm:py-6 md:py-8 w-full shrink-0 items-center px-4 sm:px-6 md:px-8 lg:px-10 border-t">
        <p className="text-xs sm:text-sm text-muted-foreground text-center sm:text-left">
          &copy; 2024 CitySync. All rights reserved.
        </p>
        <nav className="sm:ml-auto flex gap-3 sm:gap-4 md:gap-6">
          <Link
            href="#"
            className="text-xs sm:text-sm hover:underline underline-offset-4 hover:text-foreground transition-colors"
            prefetch={false}
          >
            Terms of Service
          </Link>
          <Link
            href="#"
            className="text-xs sm:text-sm hover:underline underline-offset-4 hover:text-foreground transition-colors"
            prefetch={false}
          >
            Privacy
          </Link>
        </nav>
      </footer>
    </div>
  );
}

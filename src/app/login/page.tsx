

"use client"

import Link from "next/link"
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { account } from "@/lib/appwrite";
import { AppwriteException, Models } from "appwrite";

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Loader2, Eye, EyeOff, User, Shield, Building } from "lucide-react";
import { cn } from "@/lib/utils";

type Role = "public" | "admin" | "responder";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("public");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastAttempt, setLastAttempt] = useState<number>(0);

  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    // Skip the session check that was causing the hang
    // Users can manually navigate away if they're already logged in
    console.log('Login page loaded - skipping session check to prevent hang');
  }, [router]);


  // Helper function to handle rate limiting with retry
  const withRateLimit = async <T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> => {
    for (let i = 0; i <= maxRetries; i++) {
      try {
        return await fn();
      } catch (error: any) {
        if (error.code === 429 && i < maxRetries) {
          const delay = Math.pow(2, i) * 1000; // Exponential backoff: 1s, 2s, 4s
          console.log(`Rate limited, retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }
        throw error;
      }
    }
    throw new Error('Max retries exceeded');
  };

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    // Client-side rate limiting - prevent rapid successive attempts
    const now = Date.now();
    const timeSinceLastAttempt = now - lastAttempt;
    if (timeSinceLastAttempt < 2000) { // 2 second minimum between attempts
      setError('Please wait a moment before trying again.');
      return;
    }
    setLastAttempt(now);
    
    setLoading(true);
    setError(null);

    try {
      console.log('Starting optimized Appwrite login process...');
      
      // Clear any existing session first (with rate limit handling)
      try {
        await withRateLimit(() => account.deleteSession('current'));
        console.log('Cleared existing session');
      } catch (err) {
        console.log('No existing session to clear or rate limited');
      }

      console.log('Creating new session...');
      // Create session with rate limit handling
      const session = await withRateLimit(() => account.createEmailPasswordSession(email, password));
      console.log('Session created:', session?.$id ? 'SUCCESS' : 'FAILED');
      
      console.log('Getting user info...');
      // Get user info with rate limit handling
      const user = await withRateLimit(() => account.get());
      const userRole = (user.prefs as Models.Preferences & { role?: Role })?.role || 'public';
      
      console.log(`User role: ${userRole}, Selected role: ${role}`);

      // Validate permissions before redirecting (avoid extra API calls)
      let hasPermission = false;
      let redirectUrl = '/dashboard';
      let welcomeMessage = "Welcome back.";

      if (role === 'admin') {
        hasPermission = userRole === 'admin';
        redirectUrl = '/admin';
        welcomeMessage = "Welcome back, Admin.";
      } else if (role === 'responder') {
        hasPermission = userRole === 'responder' || userRole === 'admin';
        redirectUrl = '/responder';
        welcomeMessage = "Welcome back, Responder.";
      } else {
        hasPermission = true; // Public users always allowed
      }

      if (!hasPermission) {
        // Clean up session only if permission check fails
        try {
          await withRateLimit(() => account.deleteSession('current'));
        } catch (e) {
          console.log('Failed to cleanup session after permission error');
        }
        throw new Error(`You do not have ${role} permissions.`);
      }

      // Success - show toast and redirect
      try {
        toast({ title: "Logged In!", description: welcomeMessage });
      } catch (e) { 
        console.log('Toast error:', e); 
      }
      
      console.log(`Redirecting to ${redirectUrl}...`);
      
      // Add a small delay to ensure cookie is set
      setTimeout(() => {
        window.location.href = redirectUrl;
      }, 500);
      
    } catch (err: any) {
      console.error('Login error:', err);
      let errorMessage = "Login failed. Please try again.";
      
      // Handle rate limiting specifically
      if (err.code === 429) {
        errorMessage = "Too many requests. Please wait a moment and try again.";
      } else if (err instanceof AppwriteException) {
        errorMessage = err.message;
      } else if (err instanceof Error) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
      try {
        toast({
          title: "Login failed",
          description: errorMessage,
          variant: "destructive",
        });
      } catch (e) {
        console.log('Error toast failed:', e);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setLoading(true);
    setError(null);
    
    // Demo credentials - same as landing page
    const demoEmail = "shubham07x383@gmail.com";
    const demoPassword = "12341234";

    // Set them in state for visual feedback (optional)
    setEmail(demoEmail);
    setPassword(demoPassword);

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
        await account.updatePrefs({ pincode: '560024', city: 'Bangalore', onboardingComplete: true, onboardingStep: 4 });
      } catch (err) {
        console.warn("Failed to update demo prefs", err);
      }

      // Get user info to check role
      const user = await account.get();
      const userRole = (user.prefs as Models.Preferences & { role?: Role })?.role || 'public';
      
      // Check permissions (Demo is likely public, but we check to be safe)
      let redirectUrl = '/dashboard';
      if (userRole === 'admin') redirectUrl = '/admin';
      else if (userRole === 'responder') redirectUrl = '/responder';

      toast({ title: "Logged In as Demo User!", description: "Welcome to the demo." });
      
      // Redirect
      window.location.href = redirectUrl;
      
    } catch (err: any) {
      console.error('Demo login error:', err);
      setError(err.message || "Demo login failed.");
      toast({
        title: "Demo login failed",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      // Keep loading true while redirecting to prevent user interaction
      // Only set to false if there was an error
      // But since we use window.location.href, the page will unload
      // If error, we stop loading
    }
  };

  const roleOptions: { id: Role, label: string, icon: React.ReactNode }[] = [
    { id: 'public', label: 'Public', icon: <User className="w-5 h-5" /> },
    { id: 'responder', label: 'Responder', icon: <Building className="w-5 h-5" /> },
    { id: 'admin', label: 'Admin', icon: <Shield className="w-5 h-5" /> },
  ]

  if (loading) {
    return (
        <div className="flex items-center justify-center min-h-dvh">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    );
  }

  return (
    <div className="relative flex items-center justify-center min-h-dvh bg-background p-4 overflow-hidden">
      {/* Animated Background Orbs */}
      <div aria-hidden="true" className="fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute top-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-gradient-to-br from-primary/30 via-primary/15 to-transparent blur-[100px] animate-pulse" style={{ animationDuration: '5s' }}></div>
        <div className="absolute bottom-[-20%] left-[-10%] w-[40%] h-[40%] rounded-full bg-gradient-to-tl from-orange-500/20 via-amber-500/10 to-transparent blur-[80px] animate-pulse" style={{ animationDuration: '7s', animationDelay: '2s' }}></div>
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:50px_50px]"></div>
      </div>
      <Card className="mx-auto max-w-sm w-full animate-in fade-in-80 slide-in-from-bottom-10 bg-gradient-to-br from-white/5 to-white/[0.02] border-white/10 backdrop-blur-xl shadow-2xl">
        <CardHeader>
          <CardTitle className="text-2xl">Login</CardTitle>
          <CardDescription>
            Select your role and enter your credentials.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="grid gap-4">
            <div className="grid gap-2">
                <Label>I am a...</Label>
                <div className="relative grid grid-cols-3 bg-muted p-1 rounded-full">
                  {roleOptions.map((option) => (
                    <button
                      type="button"
                      key={option.id}
                      onClick={() => setRole(option.id)}
                      className={cn(
                        "relative z-10 flex items-center justify-center gap-2 rounded-full px-3 py-1.5 text-sm transition-colors",
                        role !== option.id && "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {option.icon}
                      {option.label}
                    </button>
                  ))}
                  <div 
                    className="absolute top-1 bottom-1 bg-background rounded-full shadow-sm transition-all duration-300 ease-in-out ring-2 ring-primary"
                    style={{
                        width: 'calc(33.33% - 0.25rem)',
                        left: role === 'public' ? '0.25rem' : role === 'responder' ? '33.33%' : '66.66%'
                    }}
                  />
                </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="m@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <div className="flex items-center">
                <Label htmlFor="password">Password</Label>
                 <Link
                    href="#"
                    className="ml-auto inline-block text-sm underline"
                  >
                    Forgot your password?
                  </Link>
              </div>
              <div className="relative">
                <Input 
                  id="password" 
                  type={showPassword ? "text" : "password"} 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required 
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute inset-y-0 right-0 h-full px-3"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  <span className="sr-only">Toggle password visibility</span>
                </Button>
              </div>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full bg-gradient-to-r from-primary to-orange-500 hover:from-primary/90 hover:to-orange-500/90 shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all" disabled={loading}>
              {loading && email !== "trycitysync@gmail.com" ? <Loader2 className="animate-spin" /> : "Login"}
            </Button>
            
            <div className="relative my-2">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">Or continue with</span>
              </div>
            </div>

            <Button 
                type="button" 
                variant="outline" 
                className="w-full border-primary/30 hover:border-primary hover:bg-primary/10 transition-all"
                onClick={handleDemoLogin}
                disabled={loading}
            >
              {loading && email === "trycitysync@gmail.com" ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : null}
              🚀 Try Demo Account
            </Button>
          </form>
          <div className="mt-4 text-center text-sm">
            Don&apos;t have an account?{" "}
            <Link href="/register" className="underline">
              Sign up
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

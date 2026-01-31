

"use client";

import Link from "next/link"
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { account } from "@/lib/appwrite";
import { AppwriteException, ID, Models } from "appwrite";

type Role = "public" | "admin" | "responder";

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
import { Loader2, Eye, EyeOff } from "lucide-react";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pincode, setPincode] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [locationInfo, setLocationInfo] = useState<{ city: string; state: string } | null>(null);
  const [isFetchingLocation, setIsFetchingLocation] = useState(false);
  const [pincodeError, setPincodeError] = useState<string | null>(null);

  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    if (pincode.length === 6) {
      const fetchLocation = async () => {
        setIsFetchingLocation(true);
        setLocationInfo(null);
        setPincodeError(null);
        try {
          const response = await fetch(`/api/pincode/${pincode}`);
          const data = await response.json();
          if (response.ok && data[0]?.Status === 'Success') {
            const postOffice = data[0].PostOffice[0];
            setLocationInfo({ city: postOffice.District, state: postOffice.State });
          } else {
            setPincodeError(data.error || "Invalid pincode. Please check and try again.");
          }
        } catch (error) {
          setPincodeError("Could not fetch location data.");
        } finally {
          setIsFetchingLocation(false);
        }
      };
      fetchLocation();
    } else {
      setLocationInfo(null);
      setPincodeError(null);
    }
  }, [pincode]);


  const handleSignUp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (pincode.length !== 6 || !locationInfo || pincodeError) {
      setError("Please enter a valid 6-digit pincode.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      await account.create(ID.unique(), email, password, name);
      await account.createEmailPasswordSession(email, password);
      // Set user preferences, including the new pincode and city
      await account.updatePrefs({ role: "public", pincode: pincode, city: locationInfo.city });

      toast({
        title: "Account Created!",
        description: "You have been successfully signed up.",
      });

      router.push("/dashboard");

    } catch (err) {
      const error = err as AppwriteException;
      setError(error.message);
      toast({
        title: "Sign-up failed",
        description: error.message,
        variant: "destructive",
      });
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

    // Set them in state for visual feedback
    setEmail(demoEmail);
    setPassword(demoPassword);
    setName("Demo User");
    setPincode("560024"); // Bangalore pincode

    try {
      console.log('Starting demo login process from register page...');

      // Clear any existing session first
      try {
        await account.deleteSession('current');
      } catch (err) {
        // Ignore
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

      // Check permissions
      let redirectUrl = '/dashboard';
      if (userRole === 'admin') redirectUrl = '/admin';
      else if (userRole === 'responder') redirectUrl = '/responder';

      toast({ title: "Logged In as Demo User!", description: "Welcome to the demo." });

      // Redirect
      window.location.href = redirectUrl;

    } catch (err: any) {
      console.error('Demo login error:', err);
      // Don't show technical errors to user for demo button, just generic
      setError(err.message || "Demo login failed.");
      toast({
        title: "Demo login failed",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      // Keep loading
    }
  };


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
          <CardTitle className="text-xl">Create an Account</CardTitle>
          <CardDescription>
            Enter your information to create an account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSignUp} className="grid gap-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="full-name">Full name</Label>
                <Input id="full-name" placeholder="John Doe" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="pincode">Pincode</Label>
                <Input id="pincode" placeholder="123456" value={pincode} onChange={(e) => setPincode(e.target.value)} required maxLength={6} />
              </div>
            </div>
            <div className="h-4 -mt-2">
              {isFetchingLocation && <p className="text-xs text-muted-foreground mt-1 text-right">Fetching location...</p>}
              {locationInfo && !isFetchingLocation && (
                <p className="text-xs text-muted-foreground mt-1 text-right">{locationInfo.city}, {locationInfo.state}</p>
              )}
              {pincodeError && <p className="text-xs text-destructive mt-1 text-right">{pincodeError}</p>}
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
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Minimum 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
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

            <Button type="submit" className="w-full bg-gradient-to-r from-primary to-orange-500 hover:from-primary/90 hover:to-orange-500/90 shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all" disabled={loading || isFetchingLocation || !!pincodeError}>
              {loading && email !== "trycitysync@gmail.com" ? <Loader2 className="animate-spin" /> : "Create an account"}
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
            Already have an account?{" "}
            <Link href="/login" className="underline">
              Sign in
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

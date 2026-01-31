"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { account } from '@/lib/appwrite';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';

export default function SimpleLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'public' | 'responder' | 'admin'>('public');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const router = useRouter();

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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Clear any existing session first (with rate limit handling)
      try {
        await withRateLimit(() => account.deleteSession('current'));
      } catch (e) {
        console.log('No existing session to clear or rate limited');
      }

      // Login with rate limit handling
      await withRateLimit(() => account.createEmailPasswordSession(email, password));
      
      // Get user info with rate limit handling
      const user = await withRateLimit(() => account.get());
      const userRole = (user.prefs as any)?.role || 'public';

      // Validate permissions before redirecting (avoid extra API calls)
      let hasPermission = false;
      let redirectUrl = '/dashboard';

      if (role === 'admin') {
        hasPermission = userRole === 'admin';
        redirectUrl = '/admin';
      } else if (role === 'responder') {
        hasPermission = userRole === 'responder' || userRole === 'admin';
        redirectUrl = '/responder';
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
        throw new Error(`You do not have ${role} permissions`);
      }

      // Success - redirect
      window.location.href = redirectUrl;

    } catch (err: any) {
      let errorMessage = 'Login failed';
      
      // Handle rate limiting specifically
      if (err.code === 429) {
        errorMessage = "Too many requests. Please wait a moment and try again.";
      } else {
        errorMessage = err.message || 'Login failed';
      }
      
      setError(errorMessage);
    }
    
    setLoading(false);
  };

  return (
    <div className="flex items-center justify-center min-h-screen p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Login - Simple Version</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <Label>Role</Label>
              <div className="flex gap-2 mt-2">
                {(['public', 'responder', 'admin'] as const).map((r) => (
                  <Button
                    key={r}
                    type="button"
                    variant={role === r ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setRole(r)}
                  >
                    {r.charAt(0).toUpperCase() + r.slice(1)}
                  </Button>
                ))}
              </div>
            </div>

            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {error && (
              <div className="text-red-500 text-sm">{error}</div>
            )}

            <Button type="submit" disabled={loading} className="w-full">
              {loading ? 'Logging in...' : 'Login'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
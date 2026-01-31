"use client";

import { useEffect, useState } from 'react';
import { account } from '@/lib/appwrite';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function TestRedirectPage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkUser = async () => {
      try {
        const currentUser = await account.get();
        setUser(currentUser);
        console.log('Current user:', currentUser);
      } catch (error) {
        console.log('No user session:', error);
      }
      setLoading(false);
    };

    checkUser();
  }, []);

  const testRedirect = (path: string) => {
    console.log(`Attempting redirect to: ${path}`);
    window.location.href = path;
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="flex items-center justify-center min-h-screen p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Navigation Test</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {user ? (
            <div className="space-y-2">
              <p><strong>User:</strong> {user.name}</p>
              <p><strong>Email:</strong> {user.email}</p>
              <p><strong>Role:</strong> {user.prefs?.role || 'none'}</p>
            </div>
          ) : (
            <p>No user session found</p>
          )}
          
          <div className="space-y-2">
            <Button onClick={() => testRedirect('/admin')} className="w-full">
              Go to Admin
            </Button>
            <Button onClick={() => testRedirect('/responder')} className="w-full">
              Go to Responder
            </Button>
            <Button onClick={() => testRedirect('/dashboard')} className="w-full">
              Go to Dashboard
            </Button>
            <Button onClick={() => testRedirect('/login')} variant="outline" className="w-full">
              Go to Login
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
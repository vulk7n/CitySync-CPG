"use client";

import { useState } from 'react';
import { account } from '@/lib/appwrite';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function DebugLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  const testConnection = async () => {
    setLoading(true);
    setStatus('Testing Appwrite connection...');
    
    try {
      // Test if we can reach Appwrite
      const response = await fetch('https://fra.cloud.appwrite.io/v1/health');
      if (response.ok) {
        setStatus('✅ Appwrite server is reachable');
      } else {
        setStatus('❌ Appwrite server returned error: ' + response.status);
      }
    } catch (error) {
      setStatus('❌ Cannot reach Appwrite server: ' + error);
    }
    
    setLoading(false);
  };

  const testLogin = async () => {
    if (!email || !password) {
      setStatus('Please enter email and password');
      return;
    }

    setLoading(true);
    setStatus('Testing login...');

    try {
      // Try to delete existing session first
      try {
        await account.deleteSession('current');
        setStatus('Deleted existing session');
      } catch (e) {
        setStatus('No existing session to delete');
      }

      // Try to login
      await account.createEmailPasswordSession(email, password);
      setStatus('✅ Login successful! Checking user...');
      
      // Get user info
      const user = await account.get();
      setStatus(`✅ User info: ${user.name} (${user.email}) - Role: ${(user.prefs as any)?.role || 'none'}`);
      
    } catch (error: any) {
      setStatus('❌ Login failed: ' + (error.message || error));
    }
    
    setLoading(false);
  };

  return (
    <div className="flex items-center justify-center min-h-screen p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Debug Login</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button onClick={testConnection} disabled={loading} className="w-full">
            Test Appwrite Connection
          </Button>
          
          <Input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          
          <Input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          
          <Button onClick={testLogin} disabled={loading || !email || !password} className="w-full">
            Test Login
          </Button>
          
          <div className="min-h-[100px] p-3 bg-muted rounded text-sm">
            <strong>Status:</strong>
            <div className="mt-2 whitespace-pre-wrap">{status || 'Click a button to start testing'}</div>
          </div>
          
          <div className="text-xs text-muted-foreground">
            <p>App Config:</p>
            <p>Endpoint: {process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT}</p>
            <p>Project ID: {process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
import { NextRequest, NextResponse } from 'next/server';
import { Client, Account } from 'appwrite';

// Ensure Node.js runtime and disable caching
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

export async function GET(request: NextRequest) {
  try {
    console.log('=== AUTH DEBUG ENDPOINT ===');
    
    // Log all cookies
    const cookieHeader = request.headers.get('cookie') || '';
    console.log('Raw Cookie Header:', cookieHeader);
    console.log('Cookie Header Length:', cookieHeader.length);
    
    // Parse individual cookies
    const cookies = cookieHeader.split(';').map(c => c.trim());
    console.log('Parsed Cookies:', cookies);
    
    // Look for Appwrite session cookies
    const appwriteCookies = cookies.filter(c => 
      c.includes('a_session') || 
      c.includes('appwrite') || 
      c.includes('session')
    );
    console.log('Appwrite-related Cookies:', appwriteCookies);
    
    // Test Appwrite client setup
    const client = new Client();
    client
      .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT!)
      .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID!);
    
    console.log('Appwrite Endpoint:', process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT);
    console.log('Appwrite Project:', process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID);
    
    // Set cookies on client
    client.headers['cookie'] = cookieHeader;
    
    const account = new Account(client);
    
    // Try to get user
    const user = await account.get();
    console.log('User retrieved successfully:', {
      id: user.$id,
      email: user.email,
      name: user.name,
      prefs: user.prefs,
      labels: user.labels
    });
    
    return NextResponse.json({
      success: true,
      user: {
        id: user.$id,
        email: user.email,
        name: user.name,
        prefs: user.prefs,
        labels: user.labels
      },
      cookieCount: cookies.length,
      appwriteCookieCount: appwriteCookies.length
    });
    
  } catch (error: any) {
    console.error('AUTH DEBUG ERROR:', error);
    console.error('Error details:', {
      code: error.code,
      type: error.type,
      message: error.message,
      response: error.response
    });
    
    return NextResponse.json({
      success: false,
      error: {
        code: error.code,
        type: error.type,
        message: error.message,
        response: error.response
      },
      cookieHeader: request.headers.get('cookie') || 'NO COOKIES',
      endpoint: process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT,
      project: process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID
    }, { status: 401 });
  }
}
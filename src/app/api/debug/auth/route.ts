import { NextRequest, NextResponse } from 'next/server';
import { Client, Account } from 'appwrite';

export async function GET(request: NextRequest) {
  try {
    const projectId = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID!;
    
    // Debug cookie information
    const allCookies = request.cookies.getAll();
    const cookieHeader = request.headers.get('cookie') || '';
    
    console.log('Debug API: Project ID:', projectId);
    console.log('Debug API: All cookies:', allCookies.map(c => `${c.name}=${c.value.substring(0, 20)}...`));
    console.log('Debug API: Cookie header length:', cookieHeader.length);
    
    // Create Appwrite client
    const client = new Client();
    client
      .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT!)
      .setProject(projectId);

    // Set the session from cookie
    client.headers['cookie'] = cookieHeader;
    
    const account = new Account(client);
    const user = await account.get();

    return NextResponse.json({
      success: true,
      debug: {
        projectId,
        cookieCount: allCookies.length,
        cookieNames: allCookies.map(c => c.name),
        hasSessionCookie: allCookies.some(c => c.name.startsWith('a_session_'))
      },
      user: {
        id: user.$id,
        email: user.email,
        name: user.name,
        role: (user.prefs as any)?.role || 'public'
      }
    });
  } catch (error: any) {
    const allCookies = request.cookies.getAll();
    return NextResponse.json({
      success: false,
      debug: {
        projectId: process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID!,
        cookieCount: allCookies.length,
        cookieNames: allCookies.map(c => c.name),
        hasSessionCookie: allCookies.some(c => c.name.startsWith('a_session_'))
      },
      error: error.message,
      code: error.code,
      type: error.type
    }, { status: 401 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { Client, Account } from 'appwrite';

// Simple in-memory cache for session validation
const sessionCache = new Map<string, { user: any; expires: number }>();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// Clean up expired cache entries (called lazily instead of with setInterval)
function cleanupExpiredCache() {
  const now = Date.now();
  for (const [key, value] of sessionCache.entries()) {
    if (value.expires < now) {
      sessionCache.delete(key);
    }
  }
}

export interface AuthenticatedRequest extends NextRequest {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

/**
 * Get current Appwrite session and user info with caching
 */
export async function getAppwriteUser(request: NextRequest) {
  try {
    // Clean up expired cache entries periodically
    cleanupExpiredCache();
    
    const projectId = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID!;
    console.log('Middleware: Looking for session cookie for project:', projectId);
    
    // Debug: Log all cookies
    const allCookies = request.cookies.getAll();
    console.log('Middleware: All cookies:', allCookies.map(c => `${c.name}=${c.value.substring(0, 20)}...`));
    
    // Try different possible session cookie names
    let sessionCookie = request.cookies.get('a_session_' + projectId) || 
                       request.cookies.get(`a_session_${projectId}`) ||
                       request.cookies.get('a_session') ||
                       allCookies.find(c => c.name.startsWith('a_session_'));
    
    console.log('Middleware: Session cookie found:', sessionCookie?.name, sessionCookie?.value ? 'YES' : 'NO');
    
    if (!sessionCookie) {
      console.log('Middleware: No session cookie found');
      return null;
    }

    const sessionValue = sessionCookie.value;
    const now = Date.now();
    
    // Check cache first
    const cached = sessionCache.get(sessionValue);
    if (cached && cached.expires > now) {
      console.log('Middleware: Using cached session data');
      return cached.user;
    }

    // Create Appwrite client with the session
    const client = new Client();
    client
      .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT!)
      .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID!);

    // Set the session from cookie
    client.headers['cookie'] = request.headers.get('cookie') || '';
    
    const account = new Account(client);
    
    try {
      const user = await account.get();
      const userData = {
        id: user.$id,
        email: user.email,
        name: user.name,
        role: (user.prefs as any)?.role || 'public'
      };
      
      // Cache the result
      sessionCache.set(sessionValue, {
        user: userData,
        expires: now + CACHE_DURATION
      });
      
      console.log('Middleware: Fetched and cached user data');
      return userData;
      
    } catch (appwriteError: any) {
      // Handle rate limiting
      if (appwriteError.code === 429) {
        console.log('Middleware: Rate limited, using cached data if available');
        if (cached) {
          // Return cached data even if expired during rate limit
          return cached.user;
        }
        // If no cache and rate limited, assume session is invalid
        return null;
      }
      
      // For other errors, remove from cache and return null
      sessionCache.delete(sessionValue);
      throw appwriteError;
    }
    
  } catch (error) {
    console.error('Failed to get Appwrite user:', error);
    return null;
  }
}

/**
 * Middleware to protect admin routes
 * Checks if user is authenticated and has admin/responder permissions
 */
export async function withAdminAuth(
  request: NextRequest,
  requiredRoles: string[] = ['admin', 'responder']
) {
  try {
    const user = await getAppwriteUser(request);

    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Check if user has required role
    if (requiredRoles.length > 0 && !requiredRoles.includes(user.role)) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    // Attach user info to request
    const authenticatedRequest = request as AuthenticatedRequest;
    authenticatedRequest.user = user;

    return null; // Success - allow request to continue
  } catch (error) {
    console.error('Admin auth middleware error:', error);
    return NextResponse.json(
      { error: 'Authentication failed' },
      { status: 500 }
    );
  }
}

/**
 * Higher-order function to create protected API handlers
 */
export function createProtectedHandler(
  handler: (req: AuthenticatedRequest) => Promise<NextResponse>,
  requiredRoles: string[] = ['admin', 'responder']
) {
  return async (request: NextRequest) => {
    // Check authentication and permissions
    const authResult = await withAdminAuth(request, requiredRoles);
    
    if (authResult) {
      // Authentication/authorization failed
      return authResult;
    }

    // Call the actual handler with authenticated request
    return handler(request as AuthenticatedRequest);
  };
}

/**
 * Utility function to check if user is admin
 */
export async function isAdmin(request: NextRequest): Promise<boolean> {
  try {
    const user = await getAppwriteUser(request);
    return user?.role === 'admin';
  } catch {
    return false;
  }
}

/**
 * Utility function to check if user is responder or admin
 */
export async function isResponder(request: NextRequest): Promise<boolean> {
  try {
    const user = await getAppwriteUser(request);
    return user?.role === 'responder' || user?.role === 'admin';
  } catch {
    return false;
  }
}

/**
 * Middleware for page-level protection
 */
export async function requireAdminAccess(request: NextRequest) {
  try {
    // Skip auth check for certain paths to avoid infinite loops
    const { pathname } = request.nextUrl;
    console.log(`\n=== MIDDLEWARE: ${pathname} ===-`);
    console.log('Middleware: Request URL:', request.url);
    
    if (pathname === '/login' || pathname === '/simple-login' || pathname === '/register') {
      console.log('Middleware: Skipping auth for login/register pages');
      return NextResponse.next();
    }

    console.log('Middleware: Checking authentication for protected route');
    const user = await getAppwriteUser(request);
    
    if (!user) {
      console.log('Middleware: No valid Appwrite session found, redirecting to login');
      console.log('Middleware: Redirect URL:', new URL('/login', request.url).toString());
      return NextResponse.redirect(new URL('/login', request.url));
    }

    const userRole = user.role;
    console.log(`Middleware: User found - ID: ${user.id}, Email: ${user.email}, Role: ${userRole}`);
    
    // Check if user can access admin/responder routes
    const canAccessAdmin = userRole === 'admin' || userRole === 'responder';
    
    if (!canAccessAdmin) {
      console.log(`Middleware: User role ${userRole} denied access, redirecting to dashboard`);
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    
    console.log(`Middleware: User role ${userRole} granted access to ${pathname}`);

    return NextResponse.next();
  } catch (error) {
    console.error('Admin access check failed:', error);
    console.log('Middleware: Error occurred, redirecting to login');
    return NextResponse.redirect(new URL('/login', request.url));
  }
}

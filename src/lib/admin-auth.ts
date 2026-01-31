import { NextRequest } from 'next/server';
import { Client, Account } from 'appwrite';
import { UserRole, canAccessAdminArea, getRoleFromPrefs, hasPermission } from '@/lib/types/user-roles';

export async function verifyAdminAccess(request: NextRequest): Promise<{
  isAuthorized: boolean;
  userRole?: UserRole;
  userId?: string;
  error?: string;
}> {
  try {
    // Get session from cookies
    const sessionId = request.cookies.get('a_session_' + process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID);
    
    if (!sessionId) {
      return {
        isAuthorized: false,
        error: 'No session found'
      };
    }

    // Create client with session
    const client = new Client()
      .setEndpoint(process.env.APPWRITE_ENDPOINT!)
      .setProject(process.env.APPWRITE_PROJECT_ID!)
      .setSession(sessionId.value);

    const account = new Account(client);
    const user = await account.get();
    
    const userRole = getRoleFromPrefs(user.prefs);
    
    if (!canAccessAdminArea(userRole)) {
      return {
        isAuthorized: false,
        error: 'Insufficient permissions'
      };
    }

    return {
      isAuthorized: true,
      userRole,
      userId: user.$id
    };
  } catch (error) {
    console.error('Admin auth error:', error);
    return {
      isAuthorized: false,
      error: 'Authentication failed'
    };
  }
}

export async function verifyAdminPermission(
  request: NextRequest,
  permission: keyof typeof import('@/lib/types/user-roles').ROLE_PERMISSIONS.admin
): Promise<{
  isAuthorized: boolean;
  userRole?: UserRole;
  userId?: string;
  error?: string;
}> {
  const authResult = await verifyAdminAccess(request);
  
  if (!authResult.isAuthorized) {
    return authResult;
  }
  
  if (!hasPermission(authResult.userRole, permission)) {
    return {
      isAuthorized: false,
      error: 'Insufficient permissions for this operation'
    };
  }
  
  return authResult;
}
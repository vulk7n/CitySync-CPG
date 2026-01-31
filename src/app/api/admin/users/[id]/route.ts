import { NextRequest, NextResponse } from 'next/server';
import { 
  getUserById, 
  updateUserRole, 
  updateUserProfile, 
  updateUserStatus,
  deleteUser 
} from '@/lib/services/user-management';
import { UserRole } from '@/lib/types/user-roles';
import { Client, Account } from 'appwrite';
import { users as serverUsers } from '@/lib/appwrite-server';

// Ensure Node.js runtime and disable caching
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

const getHandler = async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) => {
  try {
    const { id } = await params;
    const user = await getUserById(id);
    
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    
    return NextResponse.json(user);
  } catch (error) {
    console.error(`Error fetching user:`, error);
    return NextResponse.json(
      { error: 'Failed to fetch user' },
      { status: 500 }
    );
  }
};

// Authentication helper - Server-side user validation
async function authenticateAdminRequest(request: NextRequest) {
  console.log('Admin users [id] API: Starting server-side authentication');
  
  try {
    // Get user ID from authorization header
    const userId = request.headers.get('x-user-id');
    
    console.log('Admin users [id] API: User ID header:', userId);
    
    if (!userId) {
      throw new Error('User ID not provided in headers');
    }
    
    // Use server-side client to validate user and role
    const user = await serverUsers.get(userId);
    const userRole = (user.prefs as any)?.role || 'public';
    
    console.log('Admin users [id] API: Server-validated user:', user.email);
    console.log('Admin users [id] API: User role:', userRole);
    
    // Only allow admin users
    if (userRole !== 'admin') {
      console.log(`Admin users [id] API: Access denied - User role '${userRole}' is not admin`);
      throw new Error('Insufficient permissions');
    }
    
    console.log('Admin users [id] API: Server-side authentication successful');
    return user;
    
  } catch (authError: any) {
    console.error('Admin users [id] API: Authentication failed:', authError.message);
    throw authError;
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await authenticateAdminRequest(request);
    return await getHandler(request, { params });
  } catch (error: any) {
    console.error('Admin users [id] GET error:', error.message);
    
    // Handle authentication errors
    if (error.message === 'Insufficient permissions') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }
    
    if (error.message === 'User ID not provided in headers') {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
}

const patchHandler = async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) => {
  try {
    const { id } = await params;
    const body = await request.json();
    const { action, ...data } = body;

    switch (action) {
      case 'update-role':
        const { role } = data;
        if (!role || !['public', 'responder', 'admin'].includes(role)) {
          return NextResponse.json(
            { error: 'Valid role is required' },
            { status: 400 }
          );
        }
        await updateUserRole(id, role as UserRole);
        return NextResponse.json({ success: true });

      case 'update-profile':
        await updateUserProfile(id, data);
        return NextResponse.json({ success: true });

      case 'update-status':
        const { status } = data;
        if (typeof status !== 'boolean') {
          return NextResponse.json(
            { error: 'Status must be a boolean' },
            { status: 400 }
          );
        }
        await updateUserStatus(id, status);
        return NextResponse.json({ success: true });

      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error(`Error updating user:`, error);
    return NextResponse.json(
      { error: 'Failed to update user' },
      { status: 500 }
    );
  }
};

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await authenticateAdminRequest(request);
    return await patchHandler(request, { params });
  } catch (error: any) {
    console.error('Admin users [id] PATCH error:', error.message);
    
    // Handle authentication errors
    if (error.message === 'Insufficient permissions') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }
    
    if (error.message === 'User ID not provided in headers') {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
}

const deleteHandler = async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  currentUserId: string
) => {
  try {
    const { id } = await params;
    
    // Prevent users from deleting themselves
    if (currentUserId === id) {
      return NextResponse.json(
        { error: 'Cannot delete your own account' },
        { status: 403 }
      );
    }

    await deleteUser(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(`Error deleting user:`, error);
    return NextResponse.json(
      { error: 'Failed to delete user' },
      { status: 500 }
    );
  }
};

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await authenticateAdminRequest(request);
    return await deleteHandler(request, { params }, user.$id);
  } catch (error: any) {
    console.error('Admin users [id] DELETE error:', error.message);
    
    // Handle authentication errors
    if (error.message === 'Insufficient permissions') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }
    
    if (error.message === 'User ID not provided in headers') {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
}

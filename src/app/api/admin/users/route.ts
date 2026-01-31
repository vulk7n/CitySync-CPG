import { NextRequest, NextResponse } from 'next/server';
import { 
  getAllUsers, 
  createUser, 
  getUserStats, 
  searchUsers,
  getUsersByRole 
} from '@/lib/services/user-management';
import { UserRole } from '@/lib/types/user-roles';
import { Client, Account } from 'appwrite';
import { users as serverUsers } from '@/lib/appwrite-server';

// Ensure Node.js runtime and disable caching
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

const getHandler = async (request: NextRequest) => {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');
    const query = searchParams.get('query');
    const role = searchParams.get('role') as UserRole;

    switch (action) {
      case 'stats':
        const stats = await getUserStats();
        return NextResponse.json(stats);

      case 'search':
        if (!query) {
          return NextResponse.json({ error: 'Query parameter required' }, { status: 400 });
        }
        const searchResults = await searchUsers(query);
        return NextResponse.json(searchResults);

      case 'by-role':
        if (!role) {
          return NextResponse.json({ error: 'Role parameter required' }, { status: 400 });
        }
        const roleUsers = await getUsersByRole(role);
        return NextResponse.json(roleUsers);

      default:
        const users = await getAllUsers();
        return NextResponse.json(users);
    }
  } catch (error) {
    console.error('Error in users API:', error);
    return NextResponse.json(
      { error: 'Failed to fetch users' },
      { status: 500 }
    );
  }
};

// Authentication helper - Server-side user validation
async function authenticateAdminRequest(request: NextRequest) {
  console.log('Admin users API: Starting server-side authentication');
  
  try {
    // Get user ID from authorization header
    const userId = request.headers.get('x-user-id');
    
    console.log('Admin users API: User ID header:', userId);
    
    if (!userId) {
      throw new Error('User ID not provided in headers');
    }
    
    // Use server-side client to validate user and role
    const user = await serverUsers.get(userId);
    const userRole = (user.prefs as any)?.role || 'public';
    
    console.log('Admin users API: Server-validated user:', user.email);
    console.log('Admin users API: User role:', userRole);
    
    // Only allow admin users to manage other users
    if (userRole !== 'admin') {
      console.log(`Admin users API: Access denied - User role '${userRole}' is not admin`);
      throw new Error('Insufficient permissions');
    }
    
    console.log('Admin users API: Server-side authentication successful');
    return user;
    
  } catch (authError: any) {
    console.error('Admin users API: Authentication failed:', authError.message);
    throw authError;
  }
}

export async function GET(request: NextRequest) {
  try {
    // Authenticate admin user
    await authenticateAdminRequest(request);
    console.log('Admin users API: Access granted, fetching data');
    
    const result = await getHandler(request);
    console.log('Admin users API: Data fetched successfully');
    return result;
  } catch (error: any) {
    console.error('Admin users API error:', error.message);
    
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

const postHandler = async (request: NextRequest) => {
  try {
    const body = await request.json();
    const { email, password, name, role = 'public' } = body;

    if (!email || !password || !name) {
      return NextResponse.json(
        { error: 'Email, password, and name are required' },
        { status: 400 }
      );
    }

    const user = await createUser(email, password, name, role as UserRole);
    
    return NextResponse.json({ 
      success: true, 
      user: {
        $id: user.$id,
        name: user.name,
        email: user.email,
        role
      }
    });
  } catch (error) {
    console.error('Error creating user:', error);
    return NextResponse.json(
      { error: 'Failed to create user' },
      { status: 500 }
    );
  }
};

export async function POST(request: NextRequest) {
  try {
    // Authenticate admin user
    await authenticateAdminRequest(request);
    return await postHandler(request);
  } catch (error: any) {
    console.error('Admin users API POST error:', error.message);
    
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

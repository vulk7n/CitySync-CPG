import { NextRequest, NextResponse } from 'next/server';
import { deleteTicketUpdate } from '@/lib/database';
import { Client, Account } from 'appwrite';
import { users as serverUsers } from '@/lib/appwrite-server';

// Ensure Node.js runtime and disable caching to preserve cookies/sessions
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

// Authentication helper - Server-side user validation
async function authenticateAdminRequest(request: NextRequest) {
  console.log('Delete update API: Starting server-side authentication');
  
  try {
    // Get user ID from authorization header (set by client)
    const authHeader = request.headers.get('authorization');
    const userId = request.headers.get('x-user-id');
    
    console.log('Delete update API: Auth header present:', !!authHeader);
    console.log('Delete update API: User ID header:', userId);
    
    if (!userId) {
      throw new Error('User ID not provided in headers');
    }
    
    // Use server-side client to validate user and role
    const user = await serverUsers.get(userId);
    const userRole = (user.prefs as any)?.role || 'public';
    
    console.log('Delete update API: Server-validated user:', user.email);
    console.log('Delete update API: User role:', userRole);
    
    if (userRole !== 'admin') {
      console.log(`Delete update API: Access denied - User role '${userRole}' is not admin`);
      throw new Error('Insufficient permissions');
    }
    
    console.log('Delete update API: Server-side authentication successful');
    return user;
    
  } catch (authError: any) {
    console.error('Delete update API: Authentication failed:', authError.message);
    throw authError;
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; updateIndex: string }> }
) {
  try {
    const { id, updateIndex } = await params;
    console.log(`Delete update API: Processing request for ticket ${id}, update index ${updateIndex}`);

    // Authenticate admin user
    await authenticateAdminRequest(request);
    console.log('Delete update API: Authentication passed, proceeding with deletion');

    // Parse updateIndex to number
    const updateIndexNum = parseInt(updateIndex, 10);
    if (isNaN(updateIndexNum)) {
      return NextResponse.json({ error: 'Invalid update index' }, { status: 400 });
    }

    // Delete the ticket update
    await deleteTicketUpdate(id, updateIndexNum);

    return NextResponse.json({ message: 'Update deleted successfully' });
  } catch (error: any) {
    console.error('Error deleting ticket update:', error);
    
    // Handle authentication errors first
    if (error.message === 'Insufficient permissions') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }
    
    // Handle other known errors
    if (error instanceof Error) {
      if (error.message === 'Ticket not found') {
        return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
      }
      if (error.message === 'Invalid update index') {
        return NextResponse.json({ error: 'Invalid update index' }, { status: 400 });
      }
    }
    
    // Check if it's an authentication error (session expired, etc.)
    if (error.code === 401 || error.message.includes('session') || error.message.includes('unauthorized')) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    
    return NextResponse.json(
      { error: 'Failed to delete ticket update' }, 
      { status: 500 }
    );
  }
}

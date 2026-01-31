import { NextRequest, NextResponse } from 'next/server';
import { updateTicket, getTicketById } from '@/lib/database';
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
    const ticket = await getTicketById(id);
    
    if (!ticket) {
      return NextResponse.json(
        { error: 'Ticket not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(ticket);
  } catch (error) {
    console.error('Error fetching ticket:', error);
    return NextResponse.json(
      { error: 'Failed to fetch ticket' },
      { status: 500 }
    );
  }
};

const patchHandler = async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  userId: string
) => {
  try {
    const { id } = await params;
    const body = await request.json();
    const { action, status, priority, updateNote, assignedTo } = body;

    if (action === 'update-status') {
      if (!updateNote || !updateNote.trim()) {
        return NextResponse.json(
          { error: 'Update note is required' },
          { status: 400 }
        );
      }

      // Create update data
      const updateData: { status?: string; priority?: string } = {};
      if (status) updateData.status = status;
      if (priority) updateData.priority = priority;

      // Update the ticket
      await updateTicket(
        id,
        updateData,
        updateNote,
        userId || 'system'
      );

      // TODO: Handle assignment to responder if assignedTo is provided
      // This would require extending the ticket schema to include assignedTo field
      if (assignedTo) {
        console.log('TODO: Implement ticket assignment to responder:', assignedTo);
      }

      return NextResponse.json({ 
        success: true,
        message: 'Ticket updated successfully'
      });
    }

    if (action === 'assign') {
      // TODO: Implement ticket assignment functionality
      return NextResponse.json(
        { error: 'Assignment functionality not yet implemented' },
        { status: 501 }
      );
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    );

  } catch (error) {
    console.error('Error updating ticket:', error);
    return NextResponse.json(
      { error: 'Failed to update ticket' },
      { status: 500 }
    );
  }
};

// Authentication helper - Server-side user validation
async function authenticateRequest(request: NextRequest) {
  console.log('Admin tickets [id] API: Starting server-side authentication');
  
  try {
    // Get user ID from authorization header
    const userId = request.headers.get('x-user-id');
    
    console.log('Admin tickets [id] API: User ID header:', userId);
    
    if (!userId) {
      throw new Error('User ID not provided in headers');
    }
    
    // Use server-side client to validate user and role
    const user = await serverUsers.get(userId);
    const userRole = (user.prefs as any)?.role || 'public';
    
    console.log('Admin tickets [id] API: Server-validated user:', user.email);
    console.log('Admin tickets [id] API: User role:', userRole);
    
    // Allow admin and responder roles
    if (userRole !== 'admin' && userRole !== 'responder') {
      console.log(`Admin tickets [id] API: Access denied - User role '${userRole}' insufficient`);
      throw new Error('Insufficient permissions');
    }
    
    console.log('Admin tickets [id] API: Server-side authentication successful');
    return user;
    
  } catch (authError: any) {
    console.error('Admin tickets [id] API: Authentication failed:', authError.message);
    throw authError;
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await authenticateRequest(request);
    return await getHandler(request, { params });
  } catch (error: any) {
    console.error('Admin tickets [id] GET error:', error.message);
    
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

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await authenticateRequest(request);
    return await patchHandler(request, { params }, user.$id);
  } catch (error: any) {
    console.error('Admin tickets [id] PATCH error:', error.message);
    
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

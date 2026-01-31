import { NextRequest, NextResponse } from 'next/server';
import { getAllTickets } from '@/lib/database';
import { Client, Account } from 'appwrite';
import { users as serverUsers } from '@/lib/appwrite-server';

// Ensure Node.js runtime and disable caching
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

const getHandler = async (request: NextRequest) => {
  try {
    const { searchParams } = new URL(request.url);
    
    // Get filtering parameters
    const status = searchParams.get('status');
    const priority = searchParams.get('priority');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const search = searchParams.get('search');
    
    // Get all tickets (for now - could be optimized with filtering in the database layer)
    console.log('Fetching all tickets from database...');
    const tickets = await getAllTickets();
    console.log('Tickets fetched:', tickets.length);
    
    // Apply client-side filtering (could be moved to database layer for better performance)
    let filteredTickets = tickets;
    
    if (status) {
      filteredTickets = filteredTickets.filter(ticket => ticket.status === status);
    }
    
    if (priority) {
      filteredTickets = filteredTickets.filter(ticket => ticket.priority === priority);
    }
    
    if (search) {
      const searchLower = search.toLowerCase();
      filteredTickets = filteredTickets.filter(ticket => 
        ticket.title.toLowerCase().includes(searchLower) ||
        ticket.description?.toLowerCase().includes(searchLower) ||
        ticket.location.toLowerCase().includes(searchLower)
      );
    }
    
    // Sort by creation date (newest first)
    filteredTickets.sort((a, b) => new Date(b.$createdAt).getTime() - new Date(a.$createdAt).getTime());
    
    // Apply pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedTickets = filteredTickets.slice(startIndex, endIndex);
    
    // Calculate total pages
    const totalPages = Math.ceil(filteredTickets.length / limit);
    
    // Get statistics
    const stats = {
      total: tickets.length,
      filtered: filteredTickets.length,
      byStatus: {
        open: tickets.filter(t => t.status === 'open').length,
        inprogress: tickets.filter(t => t.status === 'inprogress').length,
        resolved: tickets.filter(t => t.status === 'resolved').length,
        closed: tickets.filter(t => t.status === 'closed').length,
      },
      byPriority: {
        High: tickets.filter(t => t.priority === 'High').length,
        Medium: tickets.filter(t => t.priority === 'Medium').length,
        Low: tickets.filter(t => t.priority === 'Low').length,
      }
    };
    
    return NextResponse.json({
      tickets: paginatedTickets,
      pagination: {
        page,
        limit,
        totalPages,
        totalItems: filteredTickets.length,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
      stats,
    });
    
  } catch (error) {
    console.error('Error fetching tickets:', error);
    return NextResponse.json(
      { error: 'Failed to fetch tickets' },
      { status: 500 }
    );
  }
};

// Authentication helper - Server-side user validation
async function authenticateAdminRequest(request: NextRequest) {
  console.log('Admin tickets API: Starting server-side authentication');
  
  try {
    // Get user ID from authorization header
    const userId = request.headers.get('x-user-id');
    
    console.log('Admin tickets API: User ID header:', userId);
    
    if (!userId) {
      throw new Error('User ID not provided in headers');
    }
    
    // Use server-side client to validate user and role
    const user = await serverUsers.get(userId);
    const userRole = (user.prefs as any)?.role || 'public';
    
    console.log('Admin tickets API: Server-validated user:', user.email);
    console.log('Admin tickets API: User role:', userRole);
    
    // Allow admin and responder roles
    if (userRole !== 'admin' && userRole !== 'responder') {
      console.log(`Admin tickets API: Access denied - User role '${userRole}' insufficient`);
      throw new Error('Insufficient permissions');
    }
    
    console.log('Admin tickets API: Server-side authentication successful');
    return user;
    
  } catch (authError: any) {
    console.error('Admin tickets API: Authentication failed:', authError.message);
    throw authError;
  }
}

export async function GET(request: NextRequest) {
  try {
    // Authenticate admin/responder user
    await authenticateAdminRequest(request);
    console.log('Admin tickets API: Access granted, fetching tickets');
    
    const result = await getHandler(request);
    console.log('Admin tickets API: Tickets fetched successfully');
    return result;
  } catch (error: any) {
    console.error('Admin tickets API error:', error.message);
    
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

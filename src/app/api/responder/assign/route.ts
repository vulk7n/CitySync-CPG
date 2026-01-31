import { NextRequest, NextResponse } from 'next/server';
import { createProtectedHandler, AuthenticatedRequest } from '@/lib/middleware/admin-auth';
import { databases as clientDatabases } from '@/lib/appwrite';

const DATABASE_ID = 'CitySyncDB';
const TICKETS_COLLECTION_ID = 'tickets';

const assignHandler = async (request: AuthenticatedRequest) => {
  try {
    const body = await request.json();
    const { ticketId, assignedTo, estimatedResolutionTime } = body;

    if (!ticketId || !assignedTo) {
      return NextResponse.json(
        { error: 'Ticket ID and assignee are required' },
        { status: 400 }
      );
    }

    // Get current ticket to verify it exists and is not already assigned
    const ticket = await clientDatabases.getDocument(
      DATABASE_ID,
      TICKETS_COLLECTION_ID,
      ticketId
    );

    if (ticket.assignedTo && ticket.assignedTo !== assignedTo) {
      return NextResponse.json(
        { error: 'Ticket is already assigned to another responder' },
        { status: 409 }
      );
    }

    // Update ticket with assignment information
    const updatedTicket = await clientDatabases.updateDocument(
      DATABASE_ID,
      TICKETS_COLLECTION_ID,
      ticketId,
      {
        assignedTo,
        assignedAt: new Date().toISOString(),
        assignedBy: request.user?.id,
        estimatedResolutionTime,
        status: ticket.status === 'open' ? 'inprogress' : ticket.status,
      }
    );

    return NextResponse.json({
      success: true,
      ticket: updatedTicket,
      message: 'Ticket assigned successfully'
    });
  } catch (error) {
    console.error('Error assigning ticket:', error);
    return NextResponse.json(
      { error: 'Failed to assign ticket' },
      { status: 500 }
    );
  }
};

const unassignHandler = async (request: AuthenticatedRequest) => {
  try {
    const { ticketId, reason } = await request.json();

    if (!ticketId) {
      return NextResponse.json(
        { error: 'Ticket ID is required' },
        { status: 400 }
      );
    }

    // Update ticket to remove assignment
    const updatedTicket = await clientDatabases.updateDocument(
      DATABASE_ID,
      TICKETS_COLLECTION_ID,
      ticketId,
      {
        assignedTo: null,
        assignedAt: null,
        assignedBy: null,
        estimatedResolutionTime: null,
        status: 'open',
        // Add to responder notes
        responderNotes: [
          ...(Array.isArray(ticket?.responderNotes) ? ticket.responderNotes : []),
          JSON.stringify({
            id: Date.now().toString(),
            text: `Ticket unassigned. Reason: ${reason || 'No reason provided'}`,
            timestamp: new Date().toISOString(),
            responderId: request.user?.id,
            responderName: 'System',
            isInternal: true
          })
        ]
      }
    );

    return NextResponse.json({
      success: true,
      ticket: updatedTicket,
      message: 'Ticket unassigned successfully'
    });
  } catch (error) {
    console.error('Error unassigning ticket:', error);
    return NextResponse.json(
      { error: 'Failed to unassign ticket' },
      { status: 500 }
    );
  }
};

const postHandler = async (request: AuthenticatedRequest) => {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action');

  switch (action) {
    case 'assign':
      return assignHandler(request);
    case 'unassign':
      return unassignHandler(request);
    default:
      return NextResponse.json(
        { error: 'Invalid action. Use ?action=assign or ?action=unassign' },
        { status: 400 }
      );
  }
};

// Allow both admins and responders to assign tickets
export const POST = createProtectedHandler(postHandler, ['canManageTickets']);
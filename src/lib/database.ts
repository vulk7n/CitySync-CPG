
import { databases as clientDatabases, Query, ID, Permission, Role } from './appwrite';
import type { Models } from 'appwrite';
import { PriorityScoringService, PriorityScoreInput } from './priority-scoring';

const DATABASE_ID = 'CitySyncDB';
const TICKETS_COLLECTION_ID = 'tickets';
const UPVOTES_COLLECTION_ID = 'upvotes';

export interface Ticket extends Models.Document {
  title: string;
  category: 'Pothole' | 'Graffiti' | 'Broken Streetlight' | 'Trash Overflow' | 'Other';
  description: string;
  status: 'open' | 'inprogress' | 'resolved' | 'closed';
  priority: 'Low' | 'Medium' | 'High';
  reportedBy: string;
  location: string;
  address?: string;
  photoUrl?: string;
  pincode?: string;
  city?: string;
  upvoteCount?: number;
  downvoteCount?: number;
  netVotes?: number;
  // Assignment and responder fields
  assignedTo?: string; // User ID of assigned responder
  assignedAt?: string; // ISO timestamp when assigned
  assignedBy?: string; // User ID who assigned the ticket
  estimatedResolutionTime?: string; // ISO timestamp
  actualResolutionTime?: string; // ISO timestamp when resolved
  responderNotes?: string[]; // Array of JSON strings with notes
  progressPhotos?: string[]; // Array of photo URLs for progress updates
  // Priority scoring fields
  priorityScore?: number;
  severityScore?: number;
  trafficImpact?: number;
  safetyRiskLevel?: number;
  communitySupport?: number;
  locationImportance?: number;
  scoringJustification?: {
    severity?: string;
    traffic?: string;
    safety?: string;
    community?: string;
    location?: string;
  };
  lastScoredAt?: string;
}

export interface Upvote extends Models.Document {
  ticketId: string;
  userId: string;
  voteType: 'up' | 'down';
  city?: string;
  pincode?: string;
}

export interface TicketWithUpdates extends Ticket {
  updates: string[]; // JSON strings
}

export interface ResponderNote {
  id: string;
  text: string;
  timestamp: string;
  responderId: string;
  responderName: string;
  photoUrl?: string;
  isInternal?: boolean; // Whether note is visible to public
}

export interface ResponderStats {
  responderId: string;
  totalAssigned: number;
  totalResolved: number;
  totalInProgress: number;
  totalOverdue: number;
  averageResolutionTime: number; // in hours
  currentWorkload: number;
  performanceRating: number; // 0-5 stars based on resolution time and quality
  ticketsThisMonth: number;
  ticketsResolvedThisMonth: number;
  responseTimeAverage: number; // in minutes from assignment to first response
}

export interface AssignmentHistory {
  ticketId: string;
  assignedTo: string;
  assignedBy: string;
  assignedAt: string;
  unassignedAt?: string;
  unassignedBy?: string;
  reason?: string;
}

export type NewTicketData = {
  title: string;
  category: 'Pothole' | 'Graffiti' | 'Broken Streetlight' | 'Trash Overflow' | 'Other';
  priority: 'Low' | 'Medium' | 'High';
  description: string;
  location: string;
  address?: string;
  reportedBy: string;
  photoUrl?: string;
  pincode?: string;
  city?: string;
};

// Helper function to map to the schema-compliant category values
function mapCategory(category: NewTicketData['category']): string {
    const mapping = {
        'Pothole': 'pothole',
        'Graffiti': 'graffiti',
        'Broken Streetlight': 'brokenstreetlight',
        'Trash Overflow': 'trashoverflow',
        'Other': 'others'
    };
    // Ensure we handle case-insensitivity from AI and map to lowercase enum
    const key = Object.keys(mapping).find(k => k.toLowerCase() === category.toLowerCase()) as keyof typeof mapping | undefined;
    return key ? mapping[key] : category.toLowerCase().replace(/\s/g, '');
};

/**
 * Calculate and update priority score for a ticket
 */
export async function calculateTicketPriorityScore(
  ticket: Ticket,
  forceRecalculate: boolean = false
): Promise<void> {
  try {
    // Skip if already scored recently (within 24 hours) unless forced
    if (!forceRecalculate && ticket.lastScoredAt) {
      const lastScored = new Date(ticket.lastScoredAt);
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      if (lastScored > oneDayAgo) {
        return;
      }
    }

    // Prepare input for priority scoring
    const scoreInput: PriorityScoreInput = {
      title: ticket.title,
      description: ticket.description,
      category: ticket.category,
      location: ticket.location,
      address: ticket.address,
      photoUrl: ticket.photoUrl,
      upvoteCount: ticket.upvoteCount || 0,
      duplicateReportsCount: 0, // TODO: Calculate from similar tickets
      commentsCount: 0, // TODO: Calculate from updates/comments
      city: ticket.city,
      pincode: ticket.pincode
    };

    // Calculate priority score
    const scoringService = new PriorityScoringService();
    const priorityScores = await scoringService.calculatePriorityScore(scoreInput);

    // Determine priority level based on score
    let priority: 'Low' | 'Medium' | 'High' = 'Medium';
    if (priorityScores.priority_score >= 6.5) {
      priority = 'High';
    } else if (priorityScores.priority_score <= 3.5) {
      priority = 'Low';
    }

    // Update ticket with priority scores
    await clientDatabases.updateDocument(
      DATABASE_ID,
      TICKETS_COLLECTION_ID,
      ticket.$id,
      {
        priority,
        priorityScore: priorityScores.priority_score,
        severityScore: priorityScores.severity_score,
        trafficImpact: priorityScores.traffic_impact,
        safetyRiskLevel: priorityScores.safety_risk_level,
        communitySupport: priorityScores.community_support,
        locationImportance: priorityScores.location_importance,
        scoringJustification: JSON.stringify(priorityScores.justification),
        lastScoredAt: new Date().toISOString()
      }
    );
  } catch (error) {
    console.error(`Error calculating priority score for ticket ${ticket.$id}:`, error);
    // Don't throw error to prevent breaking ticket creation/updates
  }
}

export async function createTicket(
  ticketData: NewTicketData,
  userId: string
): Promise<Models.Document> {
  try {
    // Destructure to separate photoUrl and the rest of the data
    const { photoUrl, ...restOfTicketData } = ticketData;

    const documentPayload = {
      ...restOfTicketData,
      category: mapCategory(ticketData.category), // Map the category here
      status: 'open',
      updates: [],
    };
    
    // NOTE: Using Role.any() for write access is insecure for production.
    // This is a temporary fix to align with collection settings where
    // "Document Security" may not be enabled for specific user/team roles.
    const newDocument = await clientDatabases.createDocument(
      DATABASE_ID,
      TICKETS_COLLECTION_ID,
      ID.unique(),
      documentPayload,
      [
        Permission.read(Role.any()),
        Permission.update(Role.any()), // Temporarily open for debugging
        Permission.delete(Role.any()), // Temporarily open for debugging
      ]
    );

    // Calculate priority score asynchronously (don't wait for completion)
    setImmediate(async () => {
      try {
        const ticket = newDocument as Ticket;
        await calculateTicketPriorityScore(ticket, true);
      } catch (error) {
        console.error('Background priority scoring failed:', error);
      }
    });

    return newDocument;
  } catch (error) {
    console.error("[createTicket] Error creating ticket:", error);
    if (error instanceof Error) {
      throw new Error(`Failed to create ticket: ${error.message}`);
    }
    throw error;
  }
}

export async function getTicketsByCurrentUser(userId: string): Promise<Ticket[]> {
  try {
    const response = await clientDatabases.listDocuments(DATABASE_ID, TICKETS_COLLECTION_ID, [
      Query.equal('reportedBy', userId),
      Query.orderDesc('$createdAt')
    ]);
    return response.documents as unknown as Ticket[];
  } catch (error) {
    console.error("Error fetching user tickets:", error);
    throw new Error("Failed to fetch tickets");
  }
}

export async function getTicketById(ticketId: string): Promise<TicketWithUpdates | null> {
  try {
    const response = await clientDatabases.getDocument(DATABASE_ID, TICKETS_COLLECTION_ID, ticketId);
    return response as TicketWithUpdates;
  } catch (error) {
    console.error(`Error fetching ticket ${ticketId}:`, error);
    return null;
  }
}

export async function getAllTickets(): Promise<Ticket[]> {
  try {
    const response = await clientDatabases.listDocuments(DATABASE_ID, TICKETS_COLLECTION_ID, [
      Query.orderDesc('$createdAt')
    ]);
    return response.documents as unknown as Ticket[];
  } catch (error) {
    console.error("Error fetching all tickets:", error);
    throw new Error("Failed to fetch all tickets");
  }
}

export async function updateTicket(
  ticketId: string,
  data: Partial<Pick<Ticket, 'status' | 'priority'>>,
  updateNote: string,
  updatedBy: string
) {
  try {
    const ticket = await getTicketById(ticketId);
    if (!ticket) throw new Error("Ticket not found");

    const newUpdate = {
      text: updateNote,
      timestamp: new Date().toISOString(),
      updatedBy,
    };

    const existingUpdates = Array.isArray(ticket.updates) ? ticket.updates : [];
    const updatedUpdates = [...existingUpdates, JSON.stringify(newUpdate)];

    await clientDatabases.updateDocument(
      DATABASE_ID,
      TICKETS_COLLECTION_ID,
      ticketId,
      {
        ...data,
        updates: updatedUpdates,
      }
    );
  } catch (error) {
    console.error(`Error updating ticket ${ticketId}:`, error);
    throw new Error("Failed to update ticket");
  }
}

export async function deleteTicketUpdate(
  ticketId: string,
  updateIndex: number
): Promise<void> {
  try {
    const ticket = await getTicketById(ticketId);
    if (!ticket) throw new Error("Ticket not found");

    const existingUpdates = Array.isArray(ticket.updates) ? ticket.updates : [];
    
    if (updateIndex < 0 || updateIndex >= existingUpdates.length) {
      throw new Error("Invalid update index");
    }

    // Remove the update at the specified index
    const updatedUpdates = existingUpdates.filter((_, index) => index !== updateIndex);

    await clientDatabases.updateDocument(
      DATABASE_ID,
      TICKETS_COLLECTION_ID,
      ticketId,
      {
        updates: updatedUpdates,
      }
    );
  } catch (error) {
    console.error(`Error deleting update from ticket ${ticketId}:`, error);
    throw new Error("Failed to delete ticket update");
  }
}

// Upvoting Functions
export async function getUserVote(ticketId: string, userId: string): Promise<Upvote | null> {
  try {
    const response = await clientDatabases.listDocuments(DATABASE_ID, UPVOTES_COLLECTION_ID, [
      Query.equal('ticketId', ticketId),
      Query.equal('userId', userId)
    ]);
    return response.documents.length > 0 ? response.documents[0] as Upvote : null;
  } catch (error) {
    console.error(`Error getting user vote for ticket ${ticketId}:`, error);
    return null;
  }
}

export async function castVote(
  ticketId: string,
  userId: string,
  voteType: 'up' | 'down',
  userCity?: string,
  userPincode?: string
): Promise<void> {
  try {
    // Check if user already voted
    const existingVote = await getUserVote(ticketId, userId);
    
    if (existingVote) {
      if (existingVote.voteType === voteType) {
        // Same vote - remove it (toggle off)
        await clientDatabases.deleteDocument(DATABASE_ID, UPVOTES_COLLECTION_ID, existingVote.$id);
        await updateVoteCounts(ticketId);
        return;
      } else {
        // Different vote - update it
        await clientDatabases.updateDocument(
          DATABASE_ID,
          UPVOTES_COLLECTION_ID,
          existingVote.$id,
          { voteType }
        );
        await updateVoteCounts(ticketId);
        return;
      }
    }
    
    // New vote
    await clientDatabases.createDocument(
      DATABASE_ID,
      UPVOTES_COLLECTION_ID,
      ID.unique(),
      {
        ticketId,
        userId,
        voteType,
        city: userCity,
        pincode: userPincode
      },
      [
        Permission.read(Role.any()),
        Permission.update(Role.user(userId)),
        Permission.delete(Role.user(userId))
      ]
    );
    
    await updateVoteCounts(ticketId);
  } catch (error) {
    console.error(`Error casting vote for ticket ${ticketId}:`, error);
    throw new Error("Failed to cast vote");
  }
}

async function updateVoteCounts(ticketId: string): Promise<void> {
  try {
    // Get all votes for this ticket
    const upvotesResponse = await clientDatabases.listDocuments(DATABASE_ID, UPVOTES_COLLECTION_ID, [
      Query.equal('ticketId', ticketId),
      Query.equal('voteType', 'up')
    ]);
    
    const downvotesResponse = await clientDatabases.listDocuments(DATABASE_ID, UPVOTES_COLLECTION_ID, [
      Query.equal('ticketId', ticketId),
      Query.equal('voteType', 'down')
    ]);
    
    const upvoteCount = upvotesResponse.total;
    const downvoteCount = downvotesResponse.total;
    const netVotes = upvoteCount - downvoteCount;
    
    // Update ticket with new counts
    await clientDatabases.updateDocument(
      DATABASE_ID,
      TICKETS_COLLECTION_ID,
      ticketId,
      {
        upvoteCount,
        downvoteCount,
        netVotes
      }
    );

    // Recalculate priority score based on updated community support
    const ticket = await getTicketById(ticketId);
    if (ticket) {
      setImmediate(async () => {
        try {
          await calculateTicketPriorityScore(ticket as Ticket, true);
        } catch (error) {
          console.error('Background priority score update failed:', error);
        }
      });
    }
  } catch (error) {
    console.error(`Error updating vote counts for ticket ${ticketId}:`, error);
  }
}

export async function getTicketsByCity(
  city: string,
  sortBy: 'recent' | 'popular' | 'status' = 'popular'
): Promise<Ticket[]> {
  try {
    let queries: string[] = [];
    
    // Only filter by city if city is provided and not empty
    if (city && city.trim()) {
      queries.push(Query.equal('city', city));
    }
    
    switch (sortBy) {
      case 'recent':
        queries.push(Query.orderDesc('$createdAt'));
        break;
      case 'popular':
        queries.push(Query.orderDesc('netVotes'));
        break;
      case 'status':
        queries.push(Query.orderAsc('status'));
        break;
    }
    
    const response = await clientDatabases.listDocuments(DATABASE_ID, TICKETS_COLLECTION_ID, queries);
    return response.documents as unknown as Ticket[];
  } catch (error) {
    console.error(`Error fetching tickets for city ${city}:`, error);
    
    // If the error is about missing city field, try without city filter
    if (error.message && error.message.includes('city')) {
      console.warn('City field not found, fetching all tickets instead');
      try {
        let fallbackQueries: string[] = [];
        
        switch (sortBy) {
          case 'recent':
            fallbackQueries.push(Query.orderDesc('$createdAt'));
            break;
          case 'popular':
            fallbackQueries.push(Query.orderDesc('netVotes'));
            break;
          case 'status':
            fallbackQueries.push(Query.orderAsc('status'));
            break;
        }
        
        const response = await clientDatabases.listDocuments(DATABASE_ID, TICKETS_COLLECTION_ID, fallbackQueries);
        return response.documents as unknown as Ticket[];
      } catch (fallbackError) {
        console.error('Fallback query also failed:', fallbackError);
        throw new Error("Failed to fetch tickets");
      }
    }
    
    throw new Error("Failed to fetch city tickets");
  }
}

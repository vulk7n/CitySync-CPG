
import { z } from 'zod';
import { databases, ID, Permission, Role } from '@/lib/appwrite-server';

const DATABASE_ID = 'CitySyncDB';
const TICKETS_COLLECTION_ID = 'tickets';

// Zod schema for runtime validation inside the tool
export const createTicketSchema = z.object({
  title: z.string().describe('The title of the ticket.'),
  description: z.string().describe('The detailed description of the issue.'),
  category: z.enum(['Pothole', 'Graffiti', 'Broken Streetlight', 'Trash Overflow', 'Other']).describe('The category of the issue.'),
  priority: z.enum(['Low', 'Medium', 'High']).describe('The priority of the issue.'),
  location: z.string().describe('The location of the issue.'),
  photoUrl: z.string().optional().describe('The public URL of the uploaded photo of the issue.'),
  pincode: z.string().describe("The user's pincode/zipcode."),
  city: z.string().describe("The user's city name."),
});

// The actual tool definition with a simplified JSON schema for the Google API
export const createTicketTool = {
  name: 'createTicketTool',
  description: 'Creates a new issue ticket in the system and returns the new ticket ID.',
  parameters: {
    type: 'object',
    properties: {
      title: { type: 'string', description: 'The title of the ticket.' },
      description: { type: 'string', description: 'The detailed description of the issue.' },
      category: { type: 'string', description: 'The category of the issue (e.g., Pothole, Graffiti).', enum: ['Pothole', 'Graffiti', 'Broken Streetlight', 'Trash Overflow', 'Other'] },
      priority: { type: 'string', description: 'The priority of the issue.', enum: ['Low', 'Medium', 'High'] },
      location: { type: 'string', description: 'The location of the issue.' },
      photoUrl: { type: 'string', description: 'The public URL of the uploaded photo of the issue.' },
      pincode: { type: 'string', description: "The user's pincode/zipcode." },
      city: { type: 'string', description: "The user's city name." },
    },
    required: ['title', 'description', 'category', 'priority', 'location', 'pincode', 'city'],
  },
  async execute(args: z.infer<typeof createTicketSchema>) {
    console.log('[create-ticket-tool] Creating ticket with args:', args);
    try {
      const documentPayload = {
        ...args,
        status: 'Open',
        updates: [], // Initialize with empty updates
      };

      const newTicket = await databases.createDocument(
        DATABASE_ID,
        TICKETS_COLLECTION_ID,
        ID.unique(),
        documentPayload,
        [
          Permission.read(Role.any()), // For now, let anyone read. Adjust for production.
          Permission.update(Role.team('admin')),
          Permission.delete(Role.team('admin')),
        ]
      );

      console.log(`[create-ticket-tool] Successfully created ticket ID: ${newTicket.$id}`);
      return { ticketId: newTicket.$id };
    } catch (error) {
      console.error('[create-ticket-tool] Error creating ticket in Appwrite:', error);
      if (error instanceof Error) {
        console.error('[create-ticket-tool] Error details:', error.message, error.stack);
      }
      return { error: 'Failed to save the ticket to the database. Please try again later.' };
    }
  }
};

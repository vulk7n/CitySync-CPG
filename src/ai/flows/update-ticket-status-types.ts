/**
 * @fileOverview Types and schemas for the update ticket status AI flow.
 */

import { z } from 'zod';

export const UpdateTicketStatusInputSchema = z.object({
  issueDescription: z.string().describe("The original description of the reported issue."),
  currentStatus: z.enum(['open', 'inprogress', 'resolved', 'closed']).describe("The ticket's current status."),
  currentPriority: z.enum(['Low', 'Medium', 'High']).describe("The ticket's current priority."),
  updateHistory: z.string().describe("A log of all previous updates, notes from public users, and comments from responders."),
});

export type UpdateTicketStatusInput = z.infer<typeof UpdateTicketStatusInputSchema>;

export const UpdateTicketStatusOutputSchema = z.object({
  suggestedStatus: z.enum(['open', 'inprogress', 'resolved', 'closed']).describe("The suggested new status for the ticket based on the full context."),
  suggestedPriority: z.enum(['Low', 'Medium', 'High']).describe("The suggested new priority. This can be escalated or de-escalated based on new information."),
  updateSummary: z.string().describe("A concise summary of the situation to be added as an update note. Explain why the status/priority is being changed."),
});

export type UpdateTicketStatusOutput = z.infer<typeof UpdateTicketStatusOutputSchema>;
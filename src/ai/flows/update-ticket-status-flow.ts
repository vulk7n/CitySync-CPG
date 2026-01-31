'use server';

/**
 * @fileOverview An AI flow to assist admins in updating a ticket's status.
 * This file only exports async functions as required by Next.js "use server" directive.
 */

import { ai } from '@/ai/genkit';
import {
  UpdateTicketStatusInputSchema,
  UpdateTicketStatusOutputSchema,
  type UpdateTicketStatusInput,
  type UpdateTicketStatusOutput,
} from './update-ticket-status-types';

export async function updateTicketStatus(input: UpdateTicketStatusInput): Promise<UpdateTicketStatusOutput> {
  return updateTicketStatusFlow(input);
}

const updateTicketStatusPrompt = ai.definePrompt({
  name: 'updateTicketStatusPrompt',
  input: { schema: UpdateTicketStatusInputSchema },
  output: { schema: UpdateTicketStatusOutputSchema },
  prompt: `You are an AI assistant for a city management admin. Your task is to analyze the history of a reported issue and suggest the next logical step.

You will be given the original issue, its current status and priority, and a log of all updates from citizens and government responders.

Based on all this information, you must determine:
1.  The most appropriate new status for the ticket.
2.  A new priority level if the situation has changed (e.g., an issue has become more critical or is now resolved).
3.  A brief summary to be used as an update note, explaining the reasoning for the change. For example, if a responder has fixed the issue, the status should be 'resolved' and the summary should state that.

Original Issue Description:
"{{{issueDescription}}}"

Current Status: {{{currentStatus}}}
Current Priority: {{{currentPriority}}}

Update History & Notes from Responders/Public:
"{{{updateHistory}}}"
`,
});

const updateTicketStatusFlow = ai.defineFlow(
  {
    name: 'updateTicketStatusFlow',
    inputSchema: UpdateTicketStatusInputSchema,
    outputSchema: UpdateTicketStatusOutputSchema,
  },
  async (input) => {
    const { output } = await updateTicketStatusPrompt(input);
    return output!;
  }
);

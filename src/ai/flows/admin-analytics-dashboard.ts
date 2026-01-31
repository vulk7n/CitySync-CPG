'use server';

/**
 * @fileOverview Implements the Genkit flow for the AdminAnalyticsDashboard story.
 *
 * - analyzeTrendsAndAssignTicket - A function that analyzes trends in reported issues and assigns a ticket to the appropriate government employee.
 * - AnalyzeTrendsAndAssignTicketInput - The input type for the analyzeTrendsAndAssignTicket function.
 * - AnalyzeTrendsAndAssignTicketOutput - The return type for the analyzeTrendsAndAssignTicket function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeTrendsAndAssignTicketInputSchema = z.object({
  issueDescription: z.string().describe('A detailed description of the reported issue.'),
  issueCategory: z.string().describe('The category of the reported issue (e.g., potholes, graffiti).'),
  location: z.string().describe('The location where the issue was reported.'),
  priority: z.string().describe('Priority of the issue'),
});
export type AnalyzeTrendsAndAssignTicketInput = z.infer<typeof AnalyzeTrendsAndAssignTicketInputSchema>;

const AnalyzeTrendsAndAssignTicketOutputSchema = z.object({
  trendAnalysis: z.string().describe('An analysis of trends related to the reported issue, based on historical data.'),
  employeeAssignment: z.string().describe('The name or ID of the government employee to whom the ticket should be assigned.'),
  rationale: z.string().describe('The rationale behind the employee assignment, explaining why this employee is the best fit.'),
});
export type AnalyzeTrendsAndAssignTicketOutput = z.infer<typeof AnalyzeTrendsAndAssignTicketOutputSchema>;

export async function analyzeTrendsAndAssignTicket(
  input: AnalyzeTrendsAndAssignTicketInput
): Promise<AnalyzeTrendsAndAssignTicketOutput> {
  return analyzeTrendsAndAssignTicketFlow(input);
}

const analyzeTrendsAndAssignTicketPrompt = ai.definePrompt({
  name: 'analyzeTrendsAndAssignTicketPrompt',
  input: {schema: AnalyzeTrendsAndAssignTicketInputSchema},
  output: {schema: AnalyzeTrendsAndAssignTicketOutputSchema},
  prompt: `You are an AI assistant that helps government officials make data-driven decisions and allocate resources effectively.

You will receive a description of a reported issue, its category, location, and priority.

Based on this information, you will analyze trends related to the issue and determine which government employee to assign the ticket to.

Issue Description: {{{issueDescription}}}
Issue Category: {{{issueCategory}}}
Location: {{{location}}}
Priority: {{{priority}}}

Provide your output for trend analysis, employee assignment, and rationale.`,
});

const analyzeTrendsAndAssignTicketFlow = ai.defineFlow(
  {
    name: 'analyzeTrendsAndAssignTicketFlow',
    inputSchema: AnalyzeTrendsAndAssignTicketInputSchema,
    outputSchema: AnalyzeTrendsAndAssignTicketOutputSchema,
  },
  async input => {
    const {output} = await analyzeTrendsAndAssignTicketPrompt(input);
    return output!;
  }
);

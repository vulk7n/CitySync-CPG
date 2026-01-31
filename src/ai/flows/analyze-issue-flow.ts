
'use server';
/**
 * @fileOverview An AI flow to analyze and categorize a user-reported issue.
 *
 * - analyzeIssue - A function that takes a user's issue description and suggests a title, category, and priority.
 */

import { ai } from '@/ai/genkit';
import { AnalyzeIssueInputSchema, AnalyzeIssueOutputSchema, AnalyzeIssueInput, AnalyzeIssueOutput } from '@/ai/schemas/issue-analysis-schemas';

export async function analyzeIssue(input: AnalyzeIssueInput): Promise<AnalyzeIssueOutput> {
  return analyzeIssueFlow(input);
}

const analyzeIssuePrompt = ai.definePrompt({
  name: 'analyzeIssuePrompt',
  input: { schema: AnalyzeIssueInputSchema },
  output: { schema: AnalyzeIssueOutputSchema },
  model: 'googleai/gemini-2.5-flash',
  system: `You are an AI assistant for a city management application. Your task is to analyze a user's report about a local issue and classify it.

Based on the user's photo and optional description, you must determine:
- A concise 'title' for the issue (max 10 words).
- A new 'description' based *only* on what you see in the photo.
- The most appropriate 'category' from the allowed options.
- A 'priority' level: 'High' for dangers, 'Medium' for disruptions, 'Low' for minor issues.

If the user provides a description, use it as context, but your output 'description' must be based on the visual information in the photo.`,
  prompt: `
User's Description (optional):
"{{{description}}}"

User's Photo:
{{media url=photoDataUri}}
`,
});

const analyzeIssueFlow = ai.defineFlow(
  {
    name: 'analyzeIssueFlow',
    inputSchema: AnalyzeIssueInputSchema,
    outputSchema: AnalyzeIssueOutputSchema,
  },
  async input => {
    const { output } = await analyzeIssuePrompt(input);
    return output!;
  }
);

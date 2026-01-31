import { z } from 'zod';

/**
 * @fileOverview Zod schemas and TypeScript types for the issue analysis flow.
 * These are separated into their own file to avoid violating Next.js "use server" constraints.
 */

export const AnalyzeIssueInputSchema = z.object({
  description: z.string().describe('The detailed description of the issue reported by the user. Can be empty if only an image is provided.'),
  photoDataUri: z.string().describe("A photo of the issue, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."),
  location: z.string().nullable().describe('The GPS coordinates of the user. e.g., "~12.345, 67.890"'),
});
export type AnalyzeIssueInput = z.infer<typeof AnalyzeIssueInputSchema>;

export const AnalyzeIssueOutputSchema = z.object({
  title: z.string().describe('A concise, standardized title for the issue ticket (max 10 words). Example: "Large pothole on main street".'),
  description: z.string().describe('A detailed description of what is visible in the photo. Example: "The image shows a large, water-filled pothole in the middle of an asphalt road."'),
  category: z
    .enum(['Pothole', 'Graffiti', 'Broken Streetlight', 'Trash Overflow', 'Other'])
    .describe('The best category for the reported issue.'),
  priority: z.enum(['Low', 'Medium', 'High']).describe('The priority level of the issue based on its description.'),
  address: z.string().optional().describe('The human-readable address reverse geocoded from the coordinates.'),
});
export type AnalyzeIssueOutput = z.infer<typeof AnalyzeIssueOutputSchema>;

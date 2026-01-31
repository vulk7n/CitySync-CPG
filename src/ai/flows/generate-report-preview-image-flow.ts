
'use server';
/**
 * @fileOverview A Genkit flow to generate a preview image for an issue report.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const ReportPreviewInputSchema = z.object({
  photoDataUri: z.string().describe("The original photo as a data URI."),
  title: z.string(),
  description: z.string(),
  location: z.string(),
});
export type ReportPreviewInput = z.infer<typeof ReportPreviewInputSchema>;

// This is the flow that will be called by the tool
export async function generateReportPreviewImage(input: ReportPreviewInput): Promise<string> {
  return generateReportPreviewImageFlow(input);
}

const generateReportPreviewImageFlow = ai.defineFlow(
  {
    name: 'generateReportPreviewImageFlow',
    inputSchema: ReportPreviewInputSchema,
    outputSchema: z.string().describe("The data URI of the generated preview image."),
  },
  async (input) => {
    console.log('[generateReportPreviewImageFlow] Calling Gemini to generate image...');
    const { media } = await ai.generate({
      model: 'googleai/gemini-2.5-flash-image-preview',
      prompt: [
        { media: { url: input.photoDataUri } },
        { text: `Overlay the following text on the image. 
        The text should be white and highly legible against the image.
        Place it inside a semi-transparent black rounded rectangle that has a blurred background effect to ensure readability.
        
        Text to overlay:
        Title: ${input.title}
        Description: ${input.description}
        Location: ${input.location}
        `},
      ],
      config: {
        // This is crucial for image-to-image tasks
        responseModalities: ['IMAGE', 'TEXT'], 
      },
    });

    if (!media || !media.url) {
      throw new Error('Image generation failed to return a valid image.');
    }
    
    console.log('[generateReportPreviewImageFlow] Image generation successful.');
    // The media.url is already a data URI
    return media.url;
  }
);

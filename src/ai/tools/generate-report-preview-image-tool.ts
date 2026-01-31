
import { z } from 'zod';
import { generateReportPreviewImage } from '@/ai/flows/generate-report-preview-image-flow';

// Zod schema for runtime validation
export const generateReportPreviewImageSchema = z.object({
    photoDataUri: z.string().describe("The original photo of the issue, as a data URI."),
    title: z.string().describe("The title of the report."),
    description: z.string().describe("The description of the issue."),
    location: z.string().describe("The location of the issue."),
});

// Tool definition with simplified JSON schema for the Google API
export const generateReportPreviewImageTool = {
  name: 'generateReportPreviewImage',
  description: 'Generates a preview image for a report by overlaying text (title, description, location) on top of an original image. Returns a new image URL.',
  parameters: {
    type: 'object',
    properties: {
        photoDataUri: { type: 'string', description: "The original photo of the issue, as a data URI." },
        title: { type: 'string', description: "The title of the report." },
        description: { type: 'string', description: "The description of the issue." },
        location: { type: 'string', description: "The location of the issue." },
    },
    required: ['photoDataUri', 'title', 'description', 'location'],
  },
  async execute(args: z.infer<typeof generateReportPreviewImageSchema>) {
    console.log('[generate-report-preview-image-tool] Generating preview image...');
    try {
      const result = await generateReportPreviewImage(args);
      console.log('[generate-report-preview-image-tool] Preview image generated.');
      return { previewImageUrl: result }; // The flow directly returns the data URI string
    } catch (error) {
      console.error('[generate-report-preview-image-tool] Error:', error);
      return { error: 'Failed to generate report preview image.' };
    }
  },
};

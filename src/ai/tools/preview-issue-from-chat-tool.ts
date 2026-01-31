
import { z } from 'zod';
import { generateObject } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';

const google = createGoogleGenerativeAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// Zod schema for runtime validation
export const previewIssueSchema = z.object({
  description: z.string().describe("The user's raw description of the issue."),
  photoDataUri: z.string().describe("The photo of the issue as a data URI."),
  pincode: z.string().describe("The user's pincode/zipcode."),
  location: z.string().optional().describe("The user's location as a string (lat/long or address), if provided."),
});

// Schema for the structured output we want from the LLM
const issueDetailsSchema = z.object({
  title: z.string().describe("A short, descriptive title for the issue (e.g., 'Large Pothole on Main St')."),
  refinedDescription: z.string().describe("A clear, professional description of the issue based on the user's input and image."),
  category: z.enum(['Pothole', 'Graffiti', 'Broken Streetlight', 'Trash Overflow', 'Other']).describe("The category of the issue."),
  priority: z.enum(['Low', 'Medium', 'High']).describe("The priority of the issue based on severity."),
  confirmationQuestion: z.string().describe("A question to ask the user to confirm the details (e.g., 'I've drafted a ticket for a Pothole at [Location]. Does this look correct?')."),
});

async function runPreviewLogic(args: z.infer<typeof previewIssueSchema>) {
  console.log('[preview-issue-tool] Generating preview with AI...', { ...args, photoDataUri: '...truncated...' });

  try {
    const locationString = args.location || `Area around pincode ${args.pincode}`;

    const { object } = await generateObject({
      model: google('gemini-2.5-flash'),
      schema: issueDetailsSchema,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: `Analyze this issue report.\nUser Description: "${args.description}"\nLocation: "${locationString}"\n\nExtract the title, refined description, category, and priority. Also generate a confirmation question.` },
            { type: 'image', image: args.photoDataUri }
          ]
        }
      ]
    });

    console.log('[preview-issue-tool] AI Generation result:', object);

    return {
      title: object.title,
      description: object.refinedDescription,
      category: object.category,
      priority: object.priority,
      location: locationString,
      confirmationQuestion: object.confirmationQuestion,
      // We pass the original photo back so the UI can show it if needed, 
      // though usually the UI already has it. 
      // The next step (createTicket) will need the uploaded URL, not this data URI.
    };
  } catch (error) {
    console.error('[preview-issue-tool] Error generating preview:', error);
    // Fallback if AI fails
    return {
      title: "Issue Report",
      description: args.description,
      category: "Other",
      priority: "Medium",
      location: args.location || args.pincode,
      confirmationQuestion: "I've drafted a ticket based on your description. Should I submit it?",
      error: "Failed to analyze image/text fully."
    };
  }
}


// Tool definition
export const previewIssueFromChatTool = {
  name: 'previewIssueFromChat',
  description: 'Analyzes a user\'s description and photo to generate a structured preview of an issue ticket. Use either pincode or a location string if available.',
  parameters: {
    type: 'object',
    properties: {
      description: { type: 'string', description: "The user's description of the issue." },
      photoDataUri: { type: 'string', description: "The photo of the issue as a data URI." },
      pincode: { type: 'string', description: "The user's pincode/zipcode." },
      location: { type: 'string', description: "The user's location as a string, if provided from GPS." },
    },
    required: ['description', 'photoDataUri', 'pincode'],
  },
  async execute(args: z.infer<typeof previewIssueSchema>) {
    return runPreviewLogic(args);
  }
};

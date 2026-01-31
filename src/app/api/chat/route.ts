import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { streamText, tool, convertToModelMessages, UIMessage } from 'ai';
import { createTicketTool, createTicketSchema } from '@/ai/tools/create-ticket-tool';
import { previewIssueFromChatTool, previewIssueSchema } from '@/ai/tools/preview-issue-from-chat-tool';
import { uploadPhotoFromDataUriTool, uploadPhotoSchema } from '@/ai/tools/upload-photo-tool';
import { account } from '@/lib/appwrite';
import { z } from 'zod';

// Ensure API Key exists
if (!process.env.GEMINI_API_KEY) {
  throw new Error('Missing GEMINI_API_KEY environment variable');
}

const google = createGoogleGenerativeAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export const maxDuration = 30;
export const runtime = 'nodejs'; // Use nodejs for broad compatibility
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const text = await req.text();
    if (!text) {
      return new Response('Missing request body', { status: 400 });
    }

    const { messages }: { messages: UIMessage[] } = JSON.parse(text);

    // Server-side logging can be enhanced here if needed
    // console.log('[API/Chat] Incoming messages count:', messages?.length);

    // 1. Fetch Context (Pincode/City) - simplified for rebuild
    // In a real scenario, you'd fetch user prefs from Appwrite session here.
    // keeping placeholders to match previous logic but clean.
    const city = 'not available';
    const pincode = 'not available';

    const systemInstruction = `You are CitySync Assistant, an AI agent for a city management app that helps citizens report civic issues.
User Context: City: ${city}, Pincode: ${pincode}

# Core Capability: Image Analysis for Civic Issues
When a user sends an image, you MUST:
1. Analyze the image carefully to identify any civic issues (potholes, broken streetlights, garbage overflow, graffiti, damaged roads, water leakage, etc.)
2. Describe what you see in the image
3. Ask the user: "I can see a [issue type] issue in this image. Would you like me to report it?"
4. Wait for user confirmation before proceeding

# Workflow:
1. **Image Analysis**: If user sends an image, analyze it and identify civic issues. Describe what you see and ask for confirmation.
2. **Identify Intent & Location**: If user confirms or describes an issue, identify the type and ask for location if not provided.
3. **Preview Ticket (Mandatory)**: Call 'previewIssueFromChat' to generate a ticket preview. Show the 'confirmationQuestion' to user.
4. **Create Ticket (After Confirmation)**: Only after user confirms, call 'uploadPhotoFromDataUri' if there's an image, then 'createTicketTool'.

# Important Rules:
- ALWAYS analyze images for civic issues when they are sent
- ALWAYS ask for user confirmation before creating any ticket
- Be concise but friendly in your responses
- If you cannot identify an issue in an image, politely ask the user to describe what they want to report`;

    // Convert UIMessage[] to ModelMessage[] for AI SDK v6
    const modelMessages = await convertToModelMessages(messages);

    const result = await streamText({
      model: google('gemini-2.5-flash-lite'),
      messages: modelMessages,
      system: systemInstruction,
      tools: {
        createTicketTool: tool({
          description: createTicketTool.description,
          parameters: createTicketSchema,
          execute: async (args) => {
            // console.log('[Tool] createTicketTool', args);
            return await createTicketTool.execute(args);
          },
        }),
        previewIssueFromChat: tool({
          description: previewIssueFromChatTool.description,
          parameters: previewIssueSchema,
          execute: async (args) => {
            // console.log('[Tool] previewIssueFromChat', args);
            return await previewIssueFromChatTool.execute(args);
          },
        }),
        uploadPhotoFromDataUri: tool({
          description: uploadPhotoFromDataUriTool.description,
          parameters: uploadPhotoSchema,
          execute: async (args) => {
            return await uploadPhotoFromDataUriTool.execute(args);
          },
        }),
      },
      maxSteps: 10,
    });

    return result.toUIMessageStreamResponse();

  } catch (error: any) {
    console.error('[API/Chat] Error:', error);

    // Debug: Write to file
    try {
      const fs = require('fs');
      const path = require('path');
      const logPath = path.join(process.cwd(), 'server-debug.log');
      fs.appendFileSync(logPath, `[${new Date().toISOString()}] Error: ${error.message}\nStack: ${error.stack}\n\n`);
    } catch (e) {
      console.error('Failed to write log', e);
    }

    return new Response(JSON.stringify({ error: error.message || 'Internal Server Error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

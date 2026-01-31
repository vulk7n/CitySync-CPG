
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { generateText } from 'ai';

const google = createGoogleGenerativeAI({
    apiKey: process.env.GEMINI_API_KEY,
});

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
    try {
        console.log('[TestAPI] Starting generation...');
        const result = await generateText({
            model: google('gemini-1.5-flash'),
            messages: [
                { role: 'user', content: 'Hello, are you working?' }
            ],
        });

        console.log('[TestAPI] Result:', result.text);
        return new Response(JSON.stringify({ text: result.text }), { status: 200 });

    } catch (error: any) {
        console.error('[TestAPI] Error:', error);
        return new Response(JSON.stringify({ error: error.message, stack: error.stack }), { status: 500 });
    }
}

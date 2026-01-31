
import dotenv from 'dotenv';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { generateText } from 'ai';

// Load environment variables from .env file
dotenv.config();

async function main() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        console.error('❌ Error: GEMINI_API_KEY is missing in .env');
        return;
    }
    console.log('✅ Found GEMINI_API_KEY');

    const google = createGoogleGenerativeAI({
        apiKey: apiKey,
    });

    const modelName = 'gemini-2.5-flash';
    console.log(`Testing model: ${modelName}...`);

    try {
        const { text } = await generateText({
            model: google(modelName),
            prompt: 'Hello, are you working?',
        });

        console.log('✅ Model responded successfully!');
        console.log('Response:', text);
    } catch (error: any) {
        console.error('❌ Model connection failed.');
        console.error('Error details:', error);
        if (error.message?.includes('404')) {
            console.error('Hint: Model might not be supported or API key has no access.');
        }
    }
}

main();

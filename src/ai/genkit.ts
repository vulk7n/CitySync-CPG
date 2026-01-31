
import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';

export const ai = genkit({
  plugins: [
    // Temporarily disable next() plugin to fix req.json error
    // next(),
    googleAI({apiKey: process.env.GEMINI_API_KEY}),
  ],
  // The model should be specified in the flow, not globally.
});

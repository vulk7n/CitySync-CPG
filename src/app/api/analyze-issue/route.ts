
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { GoogleGenerativeAI } from '@google/generative-ai';
import { z, ZodError } from 'zod';
import { NextResponse } from 'next/server';
import { AnalyzeIssueOutputSchema, AnalyzeIssueInputSchema } from '@/ai/schemas/issue-analysis-schemas';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

async function reverseGeocode(lat: number, lon: number): Promise<string | null> {
    try {
        const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`;
        const response = await fetch(url, {
            headers: { 'User-Agent': 'CitySync/1.0' } // Nominatim requires a user-agent
        });

        if (!response.ok) {
            console.error('Reverse geocoding failed:', response.statusText);
            return null;
        }

        const data = await response.json();
        return data.display_name || null;
    } catch (error) {
        console.error('Error during reverse geocoding:', error);
        return null;
    }
}


export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { photoDataUri, description, location } = AnalyzeIssueInputSchema.parse(body);

        const model = genAI.getGenerativeModel({
            model: 'gemini-2.5-flash-lite',
            generationConfig: { responseMimeType: 'application/json' },
            systemInstruction: `You are an AI assistant for a city management application. Your task is to analyze a user's report about a local issue and classify it.
Based on the user's photo and optional description, you must determine:
- A concise 'title' for the issue (max 10 words).
- A new 'description' based *only* on what you see in the photo.
- The most appropriate 'category' from the allowed options.
- A 'priority' level: 'High' for dangers, 'Medium' for disruptions, 'Low' for minor issues.
If the user provides a description, use it as context, but your output 'description' must be based on the visual information in the photo.
Your response MUST be only a valid JSON object matching the following schema and nothing else. Do not add any explanatory text.
${JSON.stringify(AnalyzeIssueOutputSchema.shape)}
`,
        });

        const mimeTypeMatch = photoDataUri.match(/^data:(image\/[a-z]+);base64,/);
        if (!mimeTypeMatch) {
            throw new Error("Invalid data URI format for image.");
        }

        const result = await model.generateContent([
            `User's Description (optional): "${description}"`,
            {
                inlineData: {
                    mimeType: mimeTypeMatch[1],
                    data: photoDataUri.replace(mimeTypeMatch[0], ''),
                }
            }
        ]);

        let responseText = result.response.text();

        // Clean the response: remove markdown backticks and "json" label
        const jsonMatch = responseText.match(/```(json)?\n?([\s\S]*?)\n?```/);
        if (jsonMatch && jsonMatch[2]) {
            responseText = jsonMatch[2];
        }

        const parsedJson = JSON.parse(responseText);

        // Perform reverse geocoding
        let address: string | null = null;
        if (location) {
            const coordsMatch = location.match(/~(-?\d+\.\d+), (-?\d+\.\d+)/);
            if (coordsMatch) {
                const lat = parseFloat(coordsMatch[1]);
                const lon = parseFloat(coordsMatch[2]);
                address = await reverseGeocode(lat, lon);
            }
        }

        const finalOutput = {
            ...parsedJson,
            address: address || 'Address not found',
        };

        const validatedOutput = AnalyzeIssueOutputSchema.parse(finalOutput);

        return NextResponse.json(validatedOutput);

    } catch (error: any) {
        console.error('[/api/analyze-issue] Error:', error);
        let errorMessage = 'An unknown error occurred.';
        if (error instanceof ZodError) {
            errorMessage = 'Invalid input or output format.';
        } else if (error instanceof Error) {
            errorMessage = error.message;
        }
        return NextResponse.json({ error: errorMessage }, { status: 500 });
    }
}

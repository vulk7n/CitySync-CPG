

'use server';

import { createTicket } from "@/lib/database";
import { AppwriteException } from "appwrite";
import type { AnalyzeIssueOutput } from "@/ai/schemas/issue-analysis-schemas";

/**
 * Processes the final submission of an issue report.
 */
export async function processIssueSubmission(
    analysisResult: AnalyzeIssueOutput,
    location: string,
    userId: string,
    pincode: string,
    city: string,
    photoUrl?: string,
): Promise<{ newTicketId: string }> {
    
    console.log('[Server Action] Submitting issue for user:', userId);

    try {
        const newTicket = await createTicket(
            {
                ...analysisResult,
                location: location,
                reportedBy: userId,
                photoUrl: photoUrl,
                pincode: pincode,
                city: city,
                address: analysisResult.address,
            }, 
            userId
        );

        if (!newTicket || !newTicket.$id) {
             throw new Error('Ticket creation in database failed to return an ID.');
        }

        console.log('[Server Action] Successfully created ticket ID:', newTicket.$id);
        return { newTicketId: newTicket.$id };

    } catch (error) {
        console.error("[Server Action] Failed to submit report:", error);
        if (error instanceof AppwriteException) {
            throw new Error(`Submission failed: ${error.message}`);
        }
         if (error instanceof Error) {
            throw new Error(`Submission failed: ${error.message}`);
        }
        throw new Error("There was an unknown error processing your report.");
    }
}

// Function to geocode an address using Nominatim
export async function geocodeAddress(address: string): Promise<{ lat: string; lon: string; display_name: string } | null> {
    try {
        const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&format=json&limit=1`;
        const response = await fetch(url, {
            headers: { 'User-Agent': 'CitySync/1.0' } // Nominatim requires a user-agent
        });

        if (!response.ok) {
            console.error('Geocoding failed:', response.statusText);
            return null;
        }

        const data = await response.json();
        if (data && data.length > 0) {
            return { lat: data[0].lat, lon: data[0].lon, display_name: data[0].display_name };
        }
        return null;
    } catch (error) {
        console.error('Error during geocoding:', error);
        return null;
    }
}

// Function to reverse geocode coordinates using Nominatim
export async function reverseGeocode(lat: number, lon: number): Promise<string | null> {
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

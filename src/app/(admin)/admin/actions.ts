
'use server';

import { createTicket } from "@/lib/database";
import type { NewTicketData } from "@/lib/database";

// Function to geocode an address using Nominatim
async function geocodeAddress(address: string): Promise<{ lat: string; lon: string; display_name: string } | null> {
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

// Server action to create a ticket from a custom address
export async function createTicketFromAddress(address: string): Promise<{ success: boolean; message: string; ticketId?: string }> {
    console.log(`[Server Action] Seeding map with address: ${address}`);
    
    const geo = await geocodeAddress(address);

    if (!geo) {
        return { success: false, message: 'Could not find coordinates for the provided address.' };
    }

    const locationString = `~${parseFloat(geo.lat).toFixed(5)}, ${parseFloat(geo.lon).toFixed(5)}`;

    const ticketData: NewTicketData = {
        title: `Seeded: Issue at ${address.split(',')[0]}`,
        description: `This is a seeded ticket generated for prototyping purposes at address: ${geo.display_name}`,
        category: 'Other',
        priority: 'Low',
        location: locationString,
        reportedBy: 'map-seeder',
        address: geo.display_name,
        pincode: '000000', // Placeholder
        city: 'Seeded City', // Placeholder
    };

    try {
        const newTicket = await createTicket(ticketData, 'map-seeder');
        if (!newTicket || !newTicket.$id) {
            throw new Error('Ticket creation in database failed to return an ID.');
        }

        console.log(`[Server Action] Successfully created seeded ticket ID: ${newTicket.$id}`);
        return { success: true, message: 'Map marker added successfully!', ticketId: newTicket.$id };
    } catch (error: any) {
        console.error("[Server Action] Failed to seed map:", error);
        return { success: false, message: error.message || "An unknown error occurred." };
    }
}

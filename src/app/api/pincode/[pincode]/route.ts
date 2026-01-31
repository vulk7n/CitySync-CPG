
import { NextResponse } from 'next/server';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ pincode: string }> }
) {
  const { pincode } = await params;

  if (!pincode || !/^\d{6}$/.test(pincode)) {
    return NextResponse.json({ error: 'A valid 6-digit pincode is required.' }, { status: 400 });
  }

  try {
    const apiResponse = await fetch(`https://api.postalpincode.in/pincode/${pincode}`);

    if (!apiResponse.ok) {
       const errorText = await apiResponse.text();
       console.error(`[API/PINCODE] External API error for pincode ${pincode}: Status ${apiResponse.status}, Body: ${errorText}`);
       return NextResponse.json({ error: `Failed to fetch pincode data. External service responded with status: ${apiResponse.status}` }, { status: apiResponse.status });
    }

    const data = await apiResponse.json();

    // The external API returns an array, so we check the first element.
    if (!Array.isArray(data) || data.length === 0 || data[0].Status !== 'Success') {
        console.warn(`[API/PINCODE] No results found or error status for pincode: ${pincode}`, JSON.stringify(data));
        return NextResponse.json({ error: 'Invalid pincode or no data found.' }, { status: 404 });
    }

    // If successful, return the entire successful payload.
    return NextResponse.json(data);
    
  } catch (error) {
    console.error(`[API/PINCODE] Unhandled exception for pincode ${pincode}:`, error);
    return NextResponse.json({ error: 'Could not fetch location data due to an internal server error.' }, { status: 500 });
  }
}

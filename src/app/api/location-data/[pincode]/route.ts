
import { NextResponse } from 'next/server';

const OPENWEATHER_API_KEY = process.env.OPENWEATHER_API_KEY;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ pincode: string }> }
) {
  const { pincode } = await params;

  if (!OPENWEATHER_API_KEY) {
    console.error("OpenWeatherMap API key is not set in .env file.");
    return NextResponse.json({ error: 'Server configuration error: Missing API key. Please add OPENWEATHER_API_KEY to your .env file.' }, { status: 500 });
  }

  if (!pincode || !/^\d{5,6}$/.test(pincode)) {
    return NextResponse.json({ error: 'A valid pincode is required.' }, { status: 400 });
  }

  try {
    // Step 1: Get city/country from a reliable Indian pincode API
    const geoResponse = await fetch(`https://api.postalpincode.in/pincode/${pincode}`);
    if (!geoResponse.ok) {
        const errorText = await geoResponse.text();
        console.error(`[API/LOCATION-DATA] Geocoding API error for pincode ${pincode}: ${errorText}`);
        return NextResponse.json({ error: 'Could not find location for the provided pincode.' }, { status: 404 });
    }
    const geoDataArray = await geoResponse.json();

    if (!Array.isArray(geoDataArray) || geoDataArray.length === 0 || !geoDataArray[0].PostOffice || geoDataArray[0].PostOffice.length === 0) {
        console.error(`[API/LOCATION-DATA] Invalid geocoding data for pincode ${pincode}:`, geoDataArray);
        return NextResponse.json({ error: 'Could not find location for the provided pincode.' }, { status: 404 });
    }

    const postOffice = geoDataArray[0].PostOffice[0];
    const city = postOffice.District;
    const country = postOffice.Country; // e.g., "India"
    const countryCode = "IN"; // OpenWeatherMap prefers the 2-letter country code.

    // Step 2: Get Lat/Lon from OpenWeatherMap using pincode AND country code for reliability
    const coordsResponse = await fetch(`http://api.openweathermap.org/geo/1.0/zip?zip=${pincode},${countryCode}&appid=${OPENWEATHER_API_KEY}`);
     if (!coordsResponse.ok) {
        const errorText = await coordsResponse.text();
        console.error(`[API/LOCATION-DATA] OpenWeatherMap geocoding error for pincode ${pincode}: ${errorText}`);
        return NextResponse.json({ error: 'Could not find coordinates via OpenWeatherMap.' }, { status: 404 });
    }
    const coordsData = await coordsResponse.json();

    if (!coordsData.lat || !coordsData.lon) {
        console.error(`[API/LOCATION-DATA] OpenWeatherMap did not return coords for pincode ${pincode}:`, coordsData);
        return NextResponse.json({ error: 'Could not find coordinates for the provided pincode.' }, { status: 404 });
    }
    
    const { lat, lon } = coordsData;


    // Step 3: Get Weather data using the reliable coordinates
    const weatherResponse = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${OPENWEATHER_API_KEY}&units=metric`);
    if (!weatherResponse.ok) {
        const errorText = await weatherResponse.text();
        console.error(`[API/LOCATION-DATA] Weather API error for coords ${lat},${lon}: ${errorText}`);
        throw new Error('Failed to fetch weather data');
    }
    const weatherData = await weatherResponse.json();

    // Step 4: Get AQI data
    const aqiResponse = await fetch(`http://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${OPENWEATHER_API_KEY}`);
    if (!aqiResponse.ok) {
        const errorText = await aqiResponse.text();
        console.error(`[API/LOCATION-DATA] AQI API error for coords ${lat},${lon}: ${errorText}`);
        throw new Error('Failed to fetch AQI data');
    }
    const aqiData = await aqiResponse.json();
    
    // Step 5: Combine and return
    const responsePayload = {
      weather: {
        city,
        temperature: weatherData.main.temp,
        feels_like: weatherData.main.feels_like,
        description: weatherData.weather[0].description,
        icon: weatherData.weather[0].icon,
      },
      aqi: {
        value: aqiData.list[0].main.aqi,
        components: aqiData.list[0].components,
      },
      coords: {
        lat,
        lon
      }
    };

    return NextResponse.json(responsePayload);

  } catch (error) {
    console.error(`[API/LOCATION-DATA] Unhandled exception for pincode ${pincode}:`, error);
    return NextResponse.json({ error: 'Could not fetch location data due to an internal server error.' }, { status: 500 });
  }
}

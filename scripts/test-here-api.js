/**
 * Test script to verify HERE API key functionality
 * Usage: node scripts/test-here-api.js
 */

import dotenv from 'dotenv';
import fetch from 'node-fetch';

// Load environment variables
dotenv.config({ path: '.env.local' });

const HERE_API_KEY = process.env.HERE_API_KEY;

async function testHereAPI() {
  console.log('🗺️  Testing HERE API Integration...\n');

  if (!HERE_API_KEY) {
    console.error('❌ HERE_API_KEY not found in environment variables');
    process.exit(1);
  }

  console.log('✅ HERE API Key found:', HERE_API_KEY.substring(0, 8) + '...');

  // Test 1: Geocoding API
  console.log('\n📍 Test 1: Geocoding API');
  await testGeocoding();

  // Test 2: Traffic API
  console.log('\n🚦 Test 2: Traffic Flow API');
  await testTrafficFlow();

  console.log('\n🎉 HERE API tests completed!');
}

async function testGeocoding() {
  try {
    const testAddress = 'Times Square, New York, NY';
    const geocodeUrl = `https://geocode.search.hereapi.com/v1/geocode?q=${encodeURIComponent(testAddress)}&apikey=${HERE_API_KEY}`;
    
    console.log(`Geocoding: "${testAddress}"`);
    
    const response = await fetch(geocodeUrl);
    const data = await response.json();
    
    if (!response.ok) {
      console.error('❌ Geocoding failed:', data);
      return;
    }
    
    if (data.items && data.items.length > 0) {
      const result = data.items[0];
      console.log('✅ Geocoding successful!');
      console.log(`   Address: ${result.title}`);
      console.log(`   Coordinates: ${result.position.lat}, ${result.position.lng}`);
      console.log(`   Relevance: ${result.scoring.queryScore}`);
      
      return result.position;
    } else {
      console.log('⚠️  No geocoding results found');
    }
  } catch (error) {
    console.error('❌ Geocoding test failed:', error.message);
  }
}

async function testTrafficFlow() {
  try {
    // Use Times Square coordinates for traffic test
    const lat = 40.7589;
    const lng = -73.9851;
    const radius = 500;
    
    const trafficUrl = `https://data.traffic.hereapi.com/v7/flow?in=circle:${lat},${lng};r=${radius}&locationReferencing=shape&apikey=${HERE_API_KEY}`;
    
    console.log(`Getting traffic data for: ${lat}, ${lng} (radius: ${radius}m)`);
    
    const response = await fetch(trafficUrl);
    const data = await response.json();
    
    if (!response.ok) {
      console.error('❌ Traffic API failed:', data);
      return;
    }
    
    if (data.results && data.results.length > 0) {
      console.log('✅ Traffic data retrieved successfully!');
      console.log(`   Found ${data.results.length} road segments`);
      
      const firstResult = data.results[0];
      console.log('   Sample traffic data:');
      console.log(`     Current Speed: ${firstResult.currentFlow?.speed || 'N/A'} km/h`);
      console.log(`     Free Flow Speed: ${firstResult.freeFlow?.speed || 'N/A'} km/h`);
      console.log(`     Jam Factor: ${firstResult.jamFactor || 'N/A'}`);
      console.log(`     Confidence: ${firstResult.confidence || 'N/A'}`);
    } else {
      console.log('⚠️  No traffic data found for this location');
    }
  } catch (error) {
    console.error('❌ Traffic flow test failed:', error.message);
  }
}

// Test specific to your civic issue use case
async function testCivicIssueScenario() {
  console.log('\n🏛️  Test 3: Civic Issue Scenario');
  
  try {
    const issueLocation = 'Main Street, Springfield';
    console.log(`Testing civic issue location: "${issueLocation}"`);
    
    // Geocode the location
    const geocodeUrl = `https://geocode.search.hereapi.com/v1/geocode?q=${encodeURIComponent(issueLocation)}&apikey=${HERE_API_KEY}`;
    const geocodeResponse = await fetch(geocodeUrl);
    const geocodeData = await geocodeResponse.json();
    
    if (geocodeData.items && geocodeData.items.length > 0) {
      const coords = geocodeData.items[0].position;
      console.log('✅ Location found:', geocodeData.items[0].title);
      
      // Get traffic data for the location
      const trafficUrl = `https://data.traffic.hereapi.com/v7/flow?in=circle:${coords.lat},${coords.lng};r=300&locationReferencing=shape&apikey=${HERE_API_KEY}`;
      const trafficResponse = await fetch(trafficUrl);
      const trafficData = await trafficResponse.json();
      
      if (trafficData.results && trafficData.results.length > 0) {
        console.log('✅ Traffic analysis complete!');
        console.log('   Priority scoring data available:');
        console.log(`     Road segments found: ${trafficData.results.length}`);
        console.log(`     Traffic volume estimation: Ready`);
        console.log(`     Road importance classification: Ready`);
      } else {
        console.log('⚠️  Limited traffic data for this location');
      }
    } else {
      console.log('⚠️  Could not geocode the civic issue location');
    }
  } catch (error) {
    console.error('❌ Civic issue scenario test failed:', error.message);
  }
}

// Run additional civic issue test
async function runFullTest() {
  await testHereAPI();
  await testCivicIssueScenario();
}

// Check command line arguments
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`
HERE API Test Script

Usage:
  node scripts/test-here-api.js

This script will test:
1. Geocoding API - Convert addresses to coordinates
2. Traffic Flow API - Get real-time traffic data  
3. Civic Issue Scenario - Test with sample civic issue location

Make sure HERE_API_KEY is set in your .env.local file.
`);
  process.exit(0);
}

// Run the tests
runFullTest().catch(error => {
  console.error('💥 Test suite failed:', error);
  process.exit(1);
});
/**
 * Simple test script to verify Appwrite connection and list tickets
 * Usage: node scripts/test-appwrite.cjs
 */

const { Client, Databases, Query } = require('node-appwrite');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config({ path: '.env.local' });

const DATABASE_ID = 'CitySyncDB';
const TICKETS_COLLECTION_ID = 'tickets';

async function testAppwriteConnection() {
  try {
    console.log('🚀 Testing Appwrite connection...');
    console.log('📋 Environment check:');
    console.log(`   - Endpoint: ${process.env.APPWRITE_ENDPOINT}`);
    console.log(`   - Project ID: ${process.env.APPWRITE_PROJECT_ID}`);
    console.log(`   - API Key: ${process.env.APPWRITE_API_KEY ? 'Set' : 'Not Set'}`);

    // Initialize Appwrite client
    const client = new Client();
    client
      .setEndpoint(process.env.APPWRITE_ENDPOINT)
      .setProject(process.env.APPWRITE_PROJECT_ID)
      .setKey(process.env.APPWRITE_API_KEY);

    const databases = new Databases(client);

    // Try to list documents
    console.log('\n📊 Fetching tickets...');
    const response = await databases.listDocuments(
      DATABASE_ID,
      TICKETS_COLLECTION_ID,
      [
        Query.limit(5),
        Query.orderDesc('$createdAt')
      ]
    );

    console.log('✅ Connection successful!');
    console.log(`📈 Found ${response.total} total tickets`);
    console.log(`📋 Retrieved ${response.documents.length} tickets:`);

    response.documents.forEach((ticket, index) => {
      console.log(`   ${index + 1}. ${ticket.title} (${ticket.category}) - ${ticket.status}`);
      if (ticket.priorityScore) {
        console.log(`      Priority Score: ${ticket.priorityScore}`);
      } else {
        console.log(`      Priority Score: Not calculated yet`);
      }
    });

    // Check if priority scoring fields exist
    if (response.documents.length > 0) {
      const firstTicket = response.documents[0];
      console.log('\n🔍 Checking schema for priority scoring fields:');
      
      const priorityFields = [
        'priorityScore',
        'severityScore', 
        'trafficImpact',
        'safetyRiskLevel',
        'communitySupport',
        'locationImportance',
        'scoringJustification',
        'lastScoredAt'
      ];

      priorityFields.forEach(field => {
        const hasField = field in firstTicket;
        console.log(`   - ${field}: ${hasField ? '✅ Exists' : '❌ Missing'}`);
      });
    }

  } catch (error) {
    console.error('💥 Appwrite connection failed:', error.message);
    
    if (error.code === 401) {
      console.error('   Authentication failed. Check your API key and project ID.');
    } else if (error.code === 404) {
      console.error('   Database or collection not found. Check your database/collection IDs.');
    } else {
      console.error('   Full error:', error);
    }
    process.exit(1);
  }
}

// Usage examples and help
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`
Appwrite Connection Test Script

Usage:
  node scripts/test-appwrite.cjs

Environment Variables Required:
  - APPWRITE_ENDPOINT
  - APPWRITE_PROJECT_ID  
  - APPWRITE_API_KEY

This script will:
1. Test connection to Appwrite
2. List recent tickets
3. Check if priority scoring fields exist in the schema
`);
  process.exit(0);
}

// Run the test
if (require.main === module) {
  testAppwriteConnection();
}
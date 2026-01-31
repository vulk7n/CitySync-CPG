/**
 * Script to update Appwrite collection schema with priority scoring fields
 * Usage: node scripts/update-appwrite-schema.cjs
 */

const { Client, Databases } = require('node-appwrite');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config({ path: '.env.local' });

const DATABASE_ID = 'CitySyncDB';
const TICKETS_COLLECTION_ID = 'tickets';

async function updateAppwriteSchema() {
  try {
    console.log('🚀 Starting Appwrite schema update...');

    // Initialize Appwrite client
    const client = new Client();
    client
      .setEndpoint(process.env.APPWRITE_ENDPOINT)
      .setProject(process.env.APPWRITE_PROJECT_ID)
      .setKey(process.env.APPWRITE_API_KEY);

    const databases = new Databases(client);
    
    // Define the new attributes to add
    const attributesToAdd = [
      {
        key: 'priorityScore',
        type: 'float',
        size: null,
        required: false,
        default: null,
        array: false
      },
      {
        key: 'severityScore',
        type: 'float',
        size: null,
        required: false,
        default: null,
        array: false
      },
      {
        key: 'trafficImpact',
        type: 'float',
        size: null,
        required: false,
        default: null,
        array: false
      },
      {
        key: 'safetyRiskLevel',
        type: 'float',
        size: null,
        required: false,
        default: null,
        array: false
      },
      {
        key: 'communitySupport',
        type: 'float',
        size: null,
        required: false,
        default: null,
        array: false
      },
      {
        key: 'locationImportance',
        type: 'float',
        size: null,
        required: false,
        default: null,
        array: false
      },
      {
        key: 'scoringJustification',
        type: 'string',
        size: 2000,
        required: false,
        default: null,
        array: false
      },
      {
        key: 'lastScoredAt',
        type: 'datetime',
        size: null,
        required: false,
        default: null,
        array: false
      }
    ];

    console.log(`📝 Adding ${attributesToAdd.length} new attributes to tickets collection...`);

    // Add each attribute
    for (const attr of attributesToAdd) {
      try {
        console.log(`➕ Adding attribute: ${attr.key} (${attr.type})`);
        
        if (attr.type === 'float') {
          await databases.createFloatAttribute(
            DATABASE_ID,
            TICKETS_COLLECTION_ID,
            attr.key,
            attr.required,
            null, // min
            null, // max
            attr.default
          );
        } else if (attr.type === 'string') {
          await databases.createStringAttribute(
            DATABASE_ID,
            TICKETS_COLLECTION_ID,
            attr.key,
            attr.size,
            attr.required,
            attr.default,
            attr.array
          );
        } else if (attr.type === 'datetime') {
          await databases.createDatetimeAttribute(
            DATABASE_ID,
            TICKETS_COLLECTION_ID,
            attr.key,
            attr.required,
            attr.default
          );
        }
        
        console.log(`✅ Successfully added: ${attr.key}`);
        
        // Wait a bit between requests to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (error) {
        if (error.message.includes('Attribute already exists')) {
          console.log(`⚠️  Attribute ${attr.key} already exists, skipping...`);
        } else {
          console.error(`❌ Failed to add ${attr.key}:`, error.message);
        }
      }
    }

    console.log('🎉 Schema update completed!');
    console.log('📋 The following priority scoring fields have been added to the tickets collection:');
    console.log('   - priorityScore (float): Overall priority score (0-10)');
    console.log('   - severityScore (float): Severity component score (0-10)');
    console.log('   - trafficImpact (float): Traffic impact score (0-10)');
    console.log('   - safetyRiskLevel (float): Safety risk score (0-10)');
    console.log('   - communitySupport (float): Community support score (0-10)');
    console.log('   - locationImportance (float): Location importance score (0-10)');
    console.log('   - scoringJustification (string): JSON string with justifications');
    console.log('   - lastScoredAt (datetime): Timestamp of last scoring');
    console.log('');
    console.log('🏃 You can now run the priority score recalculation script:');
    console.log('   node scripts/recalculate-priority-scores.cjs');

  } catch (error) {
    console.error('💥 Schema update failed:', error.message);
    process.exit(1);
  }
}

// Usage examples and help
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`
Appwrite Schema Update Script

Usage:
  node scripts/update-appwrite-schema.cjs

Environment Variables Required:
  - APPWRITE_ENDPOINT
  - APPWRITE_PROJECT_ID  
  - APPWRITE_API_KEY

Options:
  --help, -h    Show this help message

This script will:
1. Connect to your Appwrite database
2. Add priority scoring fields to the tickets collection
3. Prepare the schema for priority score calculations
`);
  process.exit(0);
}

// Run the script
if (require.main === module) {
  updateAppwriteSchema();
}

module.exports = { updateAppwriteSchema };
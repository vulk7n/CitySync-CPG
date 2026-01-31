#!/usr/bin/env node

/**
 * Database Migration Script: Add Upvoting Feature
 * This script adds upvoting functionality to the CitySync database
 */

const { Client, Databases, ID, Permission, Role } = require('node-appwrite');
require('dotenv').config();

// Initialize Appwrite client
const client = new Client();
const databases = new Databases(client);

// Configuration
const DATABASE_ID = 'CitySyncDB';
const TICKETS_COLLECTION_ID = 'tickets';
const UPVOTES_COLLECTION_ID = 'upvotes';

// Set up client
client
  .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || 'https://cloud.appwrite.io/v1')
  .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID)
  .setKey(process.env.APPWRITE_API_KEY); // Server-side API key needed

async function addUpvotingFeature() {
  try {
    console.log('🚀 Starting upvoting feature migration...');

    // Step 1: Create upvotes collection
    console.log('📝 Creating upvotes collection...');
    
    try {
      await databases.createCollection(
        DATABASE_ID,
        UPVOTES_COLLECTION_ID,
        'upvotes',
        [
          Permission.read(Role.any()),
          Permission.create(Role.users()),
          Permission.update(Role.users()),
          Permission.delete(Role.users())
        ]
      );
      console.log('✅ Upvotes collection created successfully');
    } catch (error) {
      if (error.code === 409) {
        console.log('⚠️  Upvotes collection already exists, skipping creation');
      } else {
        throw error;
      }
    }

    // Step 2: Add attributes to upvotes collection
    console.log('📋 Adding attributes to upvotes collection...');
    
    const upvoteAttributes = [
      { key: 'ticketId', type: 'string', size: 255, required: true },
      { key: 'userId', type: 'string', size: 255, required: true },
      { key: 'voteType', type: 'enum', elements: ['up', 'down'], required: true },
      { key: 'city', type: 'string', size: 100, required: false },
      { key: 'pincode', type: 'string', size: 20, required: false }
    ];

    for (const attr of upvoteAttributes) {
      try {
        if (attr.type === 'string') {
          await databases.createStringAttribute(
            DATABASE_ID,
            UPVOTES_COLLECTION_ID,
            attr.key,
            attr.size,
            attr.required
          );
        } else if (attr.type === 'enum') {
          await databases.createEnumAttribute(
            DATABASE_ID,
            UPVOTES_COLLECTION_ID,
            attr.key,
            attr.elements,
            attr.required
          );
        }
        console.log(`✅ Added ${attr.key} attribute`);
      } catch (error) {
        if (error.code === 409) {
          console.log(`⚠️  Attribute ${attr.key} already exists, skipping`);
        } else {
          throw error;
        }
      }
    }

    // Step 3: Add upvote count attributes to tickets collection
    console.log('📈 Adding upvote count attributes to tickets collection...');
    
    const ticketAttributes = [
      { key: 'upvoteCount', type: 'integer', min: 0, max: 999999, required: false, default: 0 },
      { key: 'downvoteCount', type: 'integer', min: 0, max: 999999, required: false, default: 0 },
      { key: 'netVotes', type: 'integer', min: -999999, max: 999999, required: false, default: 0 }
    ];

    for (const attr of ticketAttributes) {
      try {
        await databases.createIntegerAttribute(
          DATABASE_ID,
          TICKETS_COLLECTION_ID,
          attr.key,
          attr.required,
          attr.min,
          attr.max,
          attr.default
        );
        console.log(`✅ Added ${attr.key} attribute to tickets`);
      } catch (error) {
        if (error.code === 409) {
          console.log(`⚠️  Attribute ${attr.key} already exists in tickets, skipping`);
        } else {
          throw error;
        }
      }
    }

    // Step 4: Create indexes for performance
    console.log('🔍 Creating indexes for better performance...');
    
    const indexes = [
      {
        collection: UPVOTES_COLLECTION_ID,
        key: 'ticket-user-index',
        type: 'key',
        attributes: ['ticketId', 'userId']
      },
      {
        collection: UPVOTES_COLLECTION_ID,
        key: 'city-index',
        type: 'key',
        attributes: ['city']
      },
      {
        collection: TICKETS_COLLECTION_ID,
        key: 'net-votes-index',
        type: 'key',
        attributes: ['netVotes']
      },
      {
        collection: TICKETS_COLLECTION_ID,
        key: 'city-votes-index',
        type: 'key',
        attributes: ['city', 'netVotes']
      }
    ];

    for (const index of indexes) {
      try {
        await databases.createIndex(
          DATABASE_ID,
          index.collection,
          index.key,
          index.type,
          index.attributes
        );
        console.log(`✅ Created ${index.key} index`);
      } catch (error) {
        if (error.code === 409) {
          console.log(`⚠️  Index ${index.key} already exists, skipping`);
        } else {
          console.log(`⚠️  Could not create index ${index.key}: ${error.message}`);
        }
      }
    }

    console.log('🎉 Migration completed successfully!');
    console.log('');
    console.log('📋 Summary of changes:');
    console.log('  • Created upvotes collection');
    console.log('  • Added vote tracking attributes');
    console.log('  • Added upvote/downvote counts to tickets');
    console.log('  • Created performance indexes');
    console.log('');
    console.log('🚀 Your CitySync app now supports community upvoting!');

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

// Run the migration
addUpvotingFeature();
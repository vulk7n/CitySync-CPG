# Database Migration: Community Upvoting Feature

This guide explains how to set up the community upvoting feature for your CitySync application.

## Prerequisites

Before running the migration, make sure you have:

1. **Appwrite Server API Key**: You need a server-side API key from your Appwrite console
2. **Environment Variables**: Proper environment configuration
3. **Database Access**: Make sure your Appwrite database (`CitySyncDB`) exists

## Environment Setup

Create or update your `.env.local` file with the following variables:

```bash
# Appwrite Configuration
NEXT_PUBLIC_APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
NEXT_PUBLIC_APPWRITE_PROJECT_ID=your_project_id

# Server-side API key (required for migration)
APPWRITE_API_KEY=your_server_api_key
```

**Important**: The `APPWRITE_API_KEY` is your server-side API key, which has full permissions to create collections and attributes. This is different from your client-side project ID.

## Running the Migration

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Run the Migration Script
```bash
npm run migrate:upvoting
```

OR directly:
```bash
node scripts/add-upvoting-feature.js
```

### Step 3: Verify Migration Success

The script will output progress information. You should see:

```
🚀 Starting upvoting feature migration...
📝 Creating upvotes collection...
✅ Upvotes collection created successfully
📋 Adding attributes to upvotes collection...
✅ Added ticketId attribute
✅ Added userId attribute
✅ Added voteType attribute
✅ Added city attribute
✅ Added pincode attribute
📈 Adding upvote count attributes to tickets collection...
✅ Added upvoteCount attribute to tickets
✅ Added downvoteCount attribute to tickets
✅ Added netVotes attribute to tickets
🔍 Creating indexes for better performance...
✅ Created ticket-user-index index
✅ Created city-index index
✅ Created net-votes-index index
✅ Created city-votes-index index
🎉 Migration completed successfully!
```

## What the Migration Does

### 1. Creates `upvotes` Collection
- **ticketId** (string): References the ticket being voted on
- **userId** (string): References the user who voted
- **voteType** (enum): Either 'up' or 'down'
- **city** (string): User's city for analytics
- **pincode** (string): User's pincode for analytics

### 2. Updates `tickets` Collection
- **upvoteCount** (integer): Total number of upvotes
- **downvoteCount** (integer): Total number of downvotes  
- **netVotes** (integer): upvoteCount - downvoteCount

### 3. Creates Performance Indexes
- **ticket-user-index**: For quick user vote lookups
- **city-index**: For filtering votes by city
- **net-votes-index**: For sorting by popularity
- **city-votes-index**: For city-specific popular sorting

## Using the Community Features

After migration, users can:

1. **View Community Reports**: Navigate to `/dashboard/community`
2. **Upvote/Downvote**: Click the arrow buttons on any report
3. **Filter & Sort**: Use filters to find relevant reports
4. **Search**: Search through community reports by title, description, or location

## Troubleshooting

### Common Issues

1. **"Permission denied" error**
   - Make sure your `APPWRITE_API_KEY` is correct and has server permissions
   - Verify the API key is set in your environment variables

2. **"Collection already exists" warnings**
   - These are safe to ignore - the script handles existing collections gracefully

3. **"Index creation failed"**
   - Some indexes might not be created immediately due to Appwrite's eventual consistency
   - This won't affect functionality, just performance optimization

### Manual Verification

After migration, you can verify the setup in your Appwrite console:

1. Go to your Appwrite project dashboard
2. Navigate to Databases → CitySyncDB
3. Check that you have these collections:
   - `tickets` (existing, with new upvote attributes)
   - `upvotes` (new collection)

## Development

The migration script is idempotent - you can run it multiple times safely. It will skip existing collections and attributes.

For development purposes, you might want to reset the migration:
1. Delete the `upvotes` collection from Appwrite console
2. Remove upvote-related attributes from `tickets` collection
3. Re-run the migration

## Features Enabled

After successful migration, your CitySync app will have:

- ✅ Community voting on reports
- ✅ Popular/trending reports sorting
- ✅ City-specific report filtering
- ✅ Real-time vote counting
- ✅ User vote tracking (prevents double-voting)
- ✅ Mobile-responsive community interface

Enjoy the enhanced community engagement features! 🎉
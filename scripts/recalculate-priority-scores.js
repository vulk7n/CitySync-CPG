/**
 * Script to recalculate priority scores for existing tickets
 * Usage: node scripts/recalculate-priority-scores.js
 */

import { Client, Databases, Query } from 'node-appwrite';
import dotenv from 'dotenv';

// We'll implement the priority scoring logic directly in this script
// since we can't import TypeScript modules directly

// Load environment variables
dotenv.config();

const DATABASE_ID = 'CitySyncDB';
const TICKETS_COLLECTION_ID = 'tickets';

async function recalculatePriorityScores() {
  try {
    console.log('🚀 Starting priority score recalculation...');

    // Initialize Appwrite client
    const client = new Client();
    client
      .setEndpoint(process.env.APPWRITE_ENDPOINT)
      .setProject(process.env.APPWRITE_PROJECT_ID)
      .setKey(process.env.APPWRITE_API_KEY);

    const databases = new Databases(client);
    
    // Initialize priority scoring service
    const scoringService = new PriorityScoringService();

    // Get all tickets
    console.log('📋 Fetching all tickets...');
    let offset = 0;
    const limit = 25;
    let totalProcessed = 0;
    let hasMore = true;

    while (hasMore) {
      const response = await databases.listDocuments(
        DATABASE_ID,
        TICKETS_COLLECTION_ID,
        [
          Query.limit(limit),
          Query.offset(offset),
          Query.orderDesc('$createdAt')
        ]
      );

      const tickets = response.documents;
      hasMore = tickets.length === limit;

      console.log(`📊 Processing batch ${Math.floor(offset / limit) + 1}: ${tickets.length} tickets`);

      for (const ticket of tickets) {
        try {
          console.log(`⚡ Processing ticket: ${ticket.title}`);

          // Prepare input for priority scoring
          const scoreInput = {
            title: ticket.title,
            description: ticket.description,
            category: ticket.category,
            location: ticket.location,
            address: ticket.address,
            photoUrl: ticket.photoUrl,
            upvoteCount: ticket.upvoteCount || 0,
            duplicateReportsCount: 0, // TODO: Calculate from similar tickets
            commentsCount: 0, // TODO: Calculate from updates/comments  
            city: ticket.city,
            pincode: ticket.pincode
          };

          // Calculate priority score
          const priorityScores = await scoringService.calculatePriorityScore(scoreInput);

          // Determine priority level based on score
          let priority = 'Medium';
          if (priorityScores.priority_score >= 7.5) {
            priority = 'High';
          } else if (priorityScores.priority_score <= 4.0) {
            priority = 'Low';
          }

          // Update ticket with priority scores
          await databases.updateDocument(
            DATABASE_ID,
            TICKETS_COLLECTION_ID,
            ticket.$id,
            {
              priority,
              priorityScore: priorityScores.priority_score,
              severityScore: priorityScores.severity_score,
              trafficImpact: priorityScores.traffic_impact,
              safetyRiskLevel: priorityScores.safety_risk_level,
              communitySupport: priorityScores.community_support,
              locationImportance: priorityScores.location_importance,
              scoringJustification: priorityScores.justification,
              lastScoredAt: new Date().toISOString()
            }
          );

          console.log(`✅ Updated ticket ${ticket.$id}: Score ${priorityScores.priority_score}, Priority ${priority}`);
          totalProcessed++;

          // Add small delay to avoid hitting rate limits
          await new Promise(resolve => setTimeout(resolve, 1000));

        } catch (error) {
          console.error(`❌ Error processing ticket ${ticket.$id}:`, error.message);
        }
      }

      offset += limit;
    }

    console.log(`🎉 Priority score recalculation completed!`);
    console.log(`📈 Total tickets processed: ${totalProcessed}`);

  } catch (error) {
    console.error('💥 Script failed:', error);
    process.exit(1);
  }
}

// Usage examples and help
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`
Priority Score Recalculation Script

Usage:
  node scripts/recalculate-priority-scores.js

Environment Variables Required:
  - APPWRITE_ENDPOINT
  - APPWRITE_PROJECT_ID  
  - APPWRITE_API_KEY
  - GEMINI_API_KEY
  - HERE_API_KEY

Options:
  --help, -h    Show this help message

This script will:
1. Fetch all tickets from the database
2. Calculate priority scores using AI and traffic data
3. Update each ticket with the calculated scores
4. Set appropriate priority levels (Low/Medium/High)
`);
  process.exit(0);
}

// Run the script
if (import.meta.url === `file://${process.argv[1]}`) {
  recalculatePriorityScores();
}

export { recalculatePriorityScores };
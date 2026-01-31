/**
 * Script to recalculate priority scores for existing tickets
 * Usage: node scripts/recalculate-priority-scores.cjs
 */

const { Client, Databases, Query } = require('node-appwrite');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const dotenv = require('dotenv');

// Dynamic import for fetch (ES module)
let fetch;
(async () => {
  const nodeFetch = await import('node-fetch');
  fetch = nodeFetch.default;
})();

// Load environment variables
dotenv.config({ path: '.env.local' });

const DATABASE_ID = 'CitySyncDB';
const TICKETS_COLLECTION_ID = 'tickets';

// Simplified Priority Scoring Service for the script
class SimplePriorityScoringService {
  constructor() {
    const geminiApiKey = process.env.GEMINI_API_KEY;
    const hereApiKey = process.env.HERE_API_KEY;

    if (!geminiApiKey) {
      throw new Error('GEMINI_API_KEY is required');
    }
    if (!hereApiKey) {
      throw new Error('HERE_API_KEY is required');
    }

    this.geminiClient = new GoogleGenerativeAI(geminiApiKey);
    this.hereApiKey = hereApiKey;
  }

  async getTrafficData(location, address) {
    try {
      const searchQuery = address || location;
      
      // HERE Geocoding API to get coordinates
      const geocodeUrl = `https://geocode.search.hereapi.com/v1/geocode?q=${encodeURIComponent(searchQuery)}&apikey=${this.hereApiKey}`;
      const geocodeResponse = await fetch(geocodeUrl);
      
      if (!geocodeResponse.ok) {
        return null;
      }
      
      const geocodeData = await geocodeResponse.json();
      
      if (!geocodeData.items || geocodeData.items.length === 0) {
        return null;
      }
      
      const { lat, lng } = geocodeData.items[0].position;
      
      // HERE Traffic API to get flow data
      const trafficUrl = `https://data.traffic.hereapi.com/v7/flow?in=circle:${lat},${lng};r=500&locationReferencing=shape&apikey=${this.hereApiKey}`;
      const trafficResponse = await fetch(trafficUrl);
      
      if (!trafficResponse.ok) {
        return null;
      }
      
      const trafficData = await trafficResponse.json();
      
      // Process traffic data
      if (trafficData.results && trafficData.results.length > 0) {
        const flow = trafficData.results[0];
        return {
          flow_speed: flow.currentFlow?.speed || 50,
          free_flow_speed: flow.freeFlow?.speed || 60,
          confidence: flow.confidence || 0.7,
          jam_factor: flow.jamFactor || 0,
          traffic_volume: this.estimateTrafficVolume(flow),
          road_importance: this.determineRoadImportance(geocodeData.items[0])
        };
      }
      
      return null;
    } catch (error) {
      console.error('Error fetching traffic data:', error.message);
      return null;
    }
  }

  estimateTrafficVolume(flow) {
    const jamFactor = flow.jamFactor || 0;
    const speedRatio = flow.currentFlow?.speed / flow.freeFlow?.speed || 1;
    const volumeScore = (jamFactor * 5) + ((1 - speedRatio) * 5);
    return Math.min(Math.max(volumeScore, 0), 10);
  }

  determineRoadImportance(geoItem) {
    const address = geoItem.address || {};
    const street = address.street || '';
    
    if (street.toLowerCase().includes('highway') || street.toLowerCase().includes('expressway')) {
      return 'primary';
    }
    if (street.toLowerCase().includes('avenue') || street.toLowerCase().includes('main')) {
      return 'secondary';
    }
    if (address.subdistrict || address.district) {
      return 'tertiary';
    }
    
    return 'residential';
  }

  async calculatePriorityScore(input) {
    try {
      // Get traffic data
      const trafficData = await this.getTrafficData(input.location, input.address);
      
      // Build context for Gemini
      const context = this.buildAnalysisContext(input, trafficData);
      
      // Use Gemini to analyze the issue and assign scores
      const model = this.geminiClient.getGenerativeModel({ model: 'gemini-1.5-flash' });
      
      const prompt = `
You are an expert civic infrastructure safety analyst. Analyze the following civic issue report and assign priority scores based on the weighted formula.

CRITICAL SAFETY GUIDELINES:
- SINKHOLES, ROAD COLLAPSES, STRUCTURAL FAILURES: Always severity_score ≥ 9, safety_risk_level ≥ 9
- ELECTRICAL HAZARDS (exposed wires, damaged poles): Always safety_risk_level ≥ 8
- WATER/SEWER MAIN BREAKS: Always severity_score ≥ 7, traffic_impact ≥ 6
- BRIDGE/OVERPASS DAMAGE: Always severity_score ≥ 8, safety_risk_level ≥ 8

SCORING CRITERIA:
- severity_score (0-10): Physical severity and structural damage extent. Rate 9-10 for sinkholes, collapses, major structural failures
- traffic_impact (0-10): Volume of people/vehicles affected by location and disruption potential
- safety_risk_level (0-10): Immediate danger to public safety. Rate 9-10 for life-threatening infrastructure failures
- community_support (0-10): Level of citizen engagement and duplicate reports
- location_importance (0-10): Critical access importance (hospitals, schools, major routes)

CONTEXT:
${context}

REQUIREMENTS:
1. Assign each score from 0-10 based on the criteria above
2. PRIORITIZE PUBLIC SAFETY - err on the side of higher scores for dangerous conditions
3. Provide a single-sentence justification for each score
4. Calculate the final priority_score using: (severity_score * 0.3) + (traffic_impact * 0.25) + (safety_risk_level * 0.2) + (community_support * 0.15) + (location_importance * 0.1)
5. Return ONLY a valid JSON object with the exact structure shown below

RESPONSE FORMAT:
{
  "severity_score": <number>,
  "traffic_impact": <number>,
  "safety_risk_level": <number>,
  "community_support": <number>,
  "location_importance": <number>,
  "priority_score": <calculated_number>,
  "justification": {
    "severity": "<single sentence>",
    "traffic": "<single sentence>",
    "safety": "<single sentence>",
    "community": "<single sentence>",
    "location": "<single sentence>"
  }
}
`;

      const result = await model.generateContent(prompt);
      const responseText = result.response.text();
      
      // Parse the JSON response
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No valid JSON found in Gemini response');
      }
      
      const scoreData = JSON.parse(jsonMatch[0]);
      
      // Validate and sanitize the response
      return this.validateAndSanitizeScores(scoreData);
      
    } catch (error) {
      console.error('Error calculating priority score:', error.message);
      
      // Fallback to basic scoring if AI fails
      return this.fallbackScoring(input, trafficData);
    }
  }

  buildAnalysisContext(input, trafficData) {
    let context = `
ISSUE DETAILS:
- Title: ${input.title}
- Category: ${input.category}
- Description: ${input.description}
- Location: ${input.location}
`;

    if (input.address) {
      context += `- Address: ${input.address}\n`;
    }

    context += `
COMMUNITY ENGAGEMENT:
- Upvotes: ${input.upvoteCount || 0}
- Duplicate Reports: ${input.duplicateReportsCount || 0}
- Comments: ${input.commentsCount || 0}
`;

    if (trafficData) {
      context += `
TRAFFIC DATA:
- Current Speed: ${trafficData.flow_speed} km/h
- Free Flow Speed: ${trafficData.free_flow_speed} km/h
- Jam Factor: ${trafficData.jam_factor}
- Estimated Traffic Volume: ${trafficData.traffic_volume}/10
- Road Type: ${trafficData.road_importance}
- Traffic Confidence: ${Math.round(trafficData.confidence * 100)}%
`;
    }

    if (input.city) {
      context += `- City: ${input.city}\n`;
    }

    if (input.photoUrl) {
      context += `- Has Photo: Yes (visual evidence available)\n`;
    }

    return context;
  }

  validateAndSanitizeScores(scores) {
    // Ensure all scores are within 0-10 range
    const sanitized = {
      severity_score: Math.min(Math.max(scores.severity_score || 0, 0), 10),
      traffic_impact: Math.min(Math.max(scores.traffic_impact || 0, 0), 10),
      safety_risk_level: Math.min(Math.max(scores.safety_risk_level || 0, 0), 10),
      community_support: Math.min(Math.max(scores.community_support || 0, 0), 10),
      location_importance: Math.min(Math.max(scores.location_importance || 0, 0), 10),
      priority_score: 0, // Will be recalculated
      justification: scores.justification || {
        severity: 'Analysis completed',
        traffic: 'Traffic impact assessed',
        safety: 'Safety risk evaluated',
        community: 'Community support measured',
        location: 'Location importance determined'
      }
    };

    // Recalculate priority score to ensure accuracy
    sanitized.priority_score = Math.round(
      ((sanitized.severity_score * 0.3) +
      (sanitized.traffic_impact * 0.25) +
      (sanitized.safety_risk_level * 0.2) +
      (sanitized.community_support * 0.15) +
      (sanitized.location_importance * 0.1)) * 100
    ) / 100;

    return sanitized;
  }

  fallbackScoring(input, trafficData) {
    // Basic rule-based scoring
    let severity_score = 5;
    let traffic_impact = 5;
    let safety_risk_level = 5;
    let community_support = 0;
    let location_importance = 5;

    // Enhanced keyword detection for critical issues
    const title = input.title.toLowerCase();
    const description = input.description.toLowerCase();
    const combinedText = `${title} ${description}`;

    // Check for critical infrastructure hazards
    const criticalKeywords = {
      sinkhole: ['sinkhole', 'sink hole', 'road collapse', 'ground collapse', 'pavement collapse'],
      structural: ['structural damage', 'building damage', 'wall collapse', 'foundation', 'crack in building'],
      electrical: ['exposed wire', 'power line down', 'electrical hazard', 'live wire', 'sparking'],
      water: ['water main break', 'burst pipe', 'flooding', 'sewage overflow', 'gas leak'],
      bridge: ['bridge damage', 'overpass', 'tunnel damage', 'guardrail down']
    };

    // Critical issue detection
    if (criticalKeywords.sinkhole.some(keyword => combinedText.includes(keyword))) {
      severity_score = 10;
      safety_risk_level = 10;
      traffic_impact = 8;
    } else if (criticalKeywords.electrical.some(keyword => combinedText.includes(keyword))) {
      severity_score = 8;
      safety_risk_level = 9;
      traffic_impact = 6;
    } else if (criticalKeywords.water.some(keyword => combinedText.includes(keyword))) {
      severity_score = 7;
      safety_risk_level = 6;
      traffic_impact = 7;
    } else if (criticalKeywords.bridge.some(keyword => combinedText.includes(keyword))) {
      severity_score = 9;
      safety_risk_level = 9;
      traffic_impact = 8;
    } else if (criticalKeywords.structural.some(keyword => combinedText.includes(keyword))) {
      severity_score = 8;
      safety_risk_level = 8;
      traffic_impact = 6;
    } else {
      // Enhanced scoring for regular infrastructure issues
      const hasPhoto = input.photoUrl ? 1 : 0;
      const sizeKeywords = ['large', 'huge', 'massive', 'deep', 'wide', 'extensive'];
      const urgentKeywords = ['urgent', 'dangerous', 'hazardous', 'blocking', 'damaged', 'broken'];
      
      const hasSizeKeyword = sizeKeywords.some(keyword => combinedText.includes(keyword)) ? 1 : 0;
      const hasUrgentKeyword = urgentKeywords.some(keyword => combinedText.includes(keyword)) ? 1 : 0;
      
      // Category-based scoring with contextual adjustments
      switch (input.category) {
        case 'Pothole':
          severity_score = 6 + hasSizeKeyword + hasUrgentKeyword;
          safety_risk_level = 7 + hasSizeKeyword;
          traffic_impact = 6 + hasSizeKeyword;
          break;
        case 'Broken Streetlight':
          severity_score = 5 + hasUrgentKeyword;
          safety_risk_level = 6 + hasUrgentKeyword;
          traffic_impact = 4;
          break;
        case 'Trash Overflow':
          severity_score = 3 + hasUrgentKeyword;
          safety_risk_level = 2;
          traffic_impact = 3;
          break;
        case 'Graffiti':
          severity_score = 2;
          safety_risk_level = 1;
          traffic_impact = 2;
          break;
        default:
          severity_score = 4 + hasUrgentKeyword;
          safety_risk_level = 4 + hasUrgentKeyword;
          traffic_impact = 4;
      }
      
      // Bonus points for having photo evidence
      if (hasPhoto) {
        severity_score = Math.min(severity_score + 1, 10);
      }
    }

    // Community support based on engagement
    const totalEngagement = (input.upvoteCount || 0) + (input.duplicateReportsCount || 0) * 2;
    community_support = Math.min(totalEngagement, 10);

    // Traffic impact based on available data
    if (trafficData) {
      traffic_impact = trafficData.traffic_volume || 5;
      
      // Adjust location importance based on road type
      switch (trafficData.road_importance) {
        case 'primary':
          location_importance = 9;
          break;
        case 'secondary':
          location_importance = 7;
          break;
        case 'tertiary':
          location_importance = 5;
          break;
        case 'residential':
          location_importance = 3;
          break;
      }
    }

    const priority_score = Math.round(
      ((severity_score * 0.3) +
      (traffic_impact * 0.25) +
      (safety_risk_level * 0.2) +
      (community_support * 0.15) +
      (location_importance * 0.1)) * 100
    ) / 100;

    return {
      severity_score,
      traffic_impact,
      safety_risk_level,
      community_support,
      location_importance,
      priority_score,
      justification: {
        severity: `${input.category} issues typically have moderate to high physical impact`,
        traffic: `Traffic impact estimated based on ${trafficData ? 'road data' : 'location type'}`,
        safety: `Safety risk assessed based on issue category and potential hazards`,
        community: `Community engagement level: ${totalEngagement} total interactions`,
        location: `Location importance determined by ${trafficData ? 'road classification' : 'general area type'}`
      }
    };
  }
}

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
    const scoringService = new SimplePriorityScoringService();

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
          if (priorityScores.priority_score >= 6.5) {
            priority = 'High';
          } else if (priorityScores.priority_score <= 3.5) {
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
              scoringJustification: JSON.stringify(priorityScores.justification),
              lastScoredAt: new Date().toISOString()
            }
          );

          console.log(`✅ Updated ticket ${ticket.$id}: Score ${priorityScores.priority_score}, Priority ${priority}`);
          totalProcessed++;

          // Add small delay to avoid hitting rate limits
          await new Promise(resolve => setTimeout(resolve, 2000));

        } catch (error) {
          console.error(`❌ Error processing ticket ${ticket.$id}:`, error.message);
        }
      }

      offset += limit;
    }

    console.log(`🎉 Priority score recalculation completed!`);
    console.log(`📈 Total tickets processed: ${totalProcessed}`);

  } catch (error) {
    console.error('💥 Script failed:', error.message);
    process.exit(1);
  }
}

// Usage examples and help
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`
Priority Score Recalculation Script

Usage:
  node scripts/recalculate-priority-scores.cjs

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
if (require.main === module) {
  recalculatePriorityScores();
}
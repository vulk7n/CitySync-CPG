# Civic Issue Priority Scoring System

This system automatically calculates priority scores for civic issue reports using AI analysis and traffic data to help government officials triage and escalate issues in the correct order.

## Overview

The priority scoring system uses a weighted formula based on five key factors:

- **Severity Score** (0-10, weight 0.3): Physical severity of the issue
- **Traffic Impact** (0-10, weight 0.25): Volume of people/vehicles affected by location
- **Safety Risk Level** (0-10, weight 0.2): Potential for injury or immediate hazard
- **Community Support** (0-10, weight 0.15): Number of upvotes and duplicate reports
- **Location Importance** (0-10, weight 0.1): Critical access importance (hospitals, schools, etc.)

**Final Formula:**
```
priority_score = (severity_score × 0.3) + (traffic_impact × 0.25) + (safety_risk_level × 0.2) + (community_support × 0.15) + (location_importance × 0.1)
```

## Setup

### Environment Variables

Add the following environment variables to your `.env` file:

```env
# Required API keys
GEMINI_API_KEY=your_gemini_api_key
HERE_API_KEY=your_here_api_key

# Appwrite configuration (should already be set)
APPWRITE_ENDPOINT=https://fra.cloud.appwrite.io/v1
APPWRITE_PROJECT_ID=your_project_id
APPWRITE_API_KEY=your_server_api_key
```

### API Keys Setup

1. **Gemini API Key**: Get from [Google AI Studio](https://aistudio.google.com/app/apikey)
2. **HERE API Key**: Get from [HERE Developer Portal](https://developer.here.com/)

## Usage

### Automatic Scoring

The system automatically calculates priority scores when:
- New tickets are created
- Vote counts are updated
- Manual recalculation is triggered

### API Endpoint

#### POST `/api/priority-score`

Calculate priority score for a civic issue.

**Request Body:**
```json
{
  "title": "Large pothole on Main Street",
  "description": "Deep pothole causing vehicles to swerve",
  "category": "Pothole",
  "location": "Main Street near Lincoln Elementary",
  "address": "123 Main Street, Downtown",
  "upvoteCount": 15,
  "duplicateReportsCount": 3,
  "commentsCount": 8,
  "city": "Springfield",
  "photoUrl": "https://example.com/photo.jpg"
}
```

**Response:**
```json
{
  "severity_score": 8,
  "traffic_impact": 7,
  "safety_risk_level": 9,
  "community_support": 8,
  "location_importance": 7,
  "priority_score": 7.95,
  "justification": {
    "severity": "Large, deep pothole covers significant portion of roadway.",
    "traffic": "High-traffic area near school with daily volume over 2000 vehicles.",
    "safety": "Extreme safety risk due to swerving behavior near school zone.",
    "community": "Strong community engagement with 15 upvotes and 3 duplicate reports.",
    "location": "Critical location near elementary school and on main thoroughfare."
  }
}
```

#### GET `/api/priority-score?test=sample`

Test the API with sample data.

### Database Integration

The system automatically updates tickets with priority scoring data:

```typescript
interface Ticket {
  // ... existing fields
  priorityScore?: number;
  severityScore?: number;
  trafficImpact?: number;
  safetyRiskLevel?: number;
  communitySupport?: number;
  locationImportance?: number;
  scoringJustification?: {
    severity?: string;
    traffic?: string;
    safety?: string;
    community?: string;
    location?: string;
  };
  lastScoredAt?: string;
}
```

### Manual Recalculation

To recalculate priority scores for all existing tickets:

```bash
npm run recalculate:priority
```

This script will:
1. Fetch all tickets from the database
2. Calculate priority scores using AI and traffic data
3. Update each ticket with the calculated scores
4. Set appropriate priority levels (Low/Medium/High)

### Priority Level Mapping

Based on the calculated priority score:
- **High Priority**: Score ≥ 7.5
- **Medium Priority**: 4.0 < Score < 7.5  
- **Low Priority**: Score ≤ 4.0

## Technical Architecture

### Components

1. **PriorityScoringService** (`src/lib/priority-scoring.ts`)
   - Main service class handling AI analysis and traffic data
   - Integrates with Gemini AI and HERE API
   - Includes fallback scoring for when APIs fail

2. **Priority Score API** (`src/app/api/priority-score/route.ts`)
   - RESTful endpoint for calculating priority scores
   - Input validation and error handling
   - Test endpoint for development

3. **Database Integration** (`src/lib/database.ts`)
   - Automatic scoring on ticket creation
   - Priority score recalculation on vote updates
   - Extended Ticket interface with scoring fields

4. **Recalculation Script** (`scripts/recalculate-priority-scores.js`)
   - Batch processing for existing tickets
   - Rate limiting and error handling
   - Progress tracking and logging

### AI Analysis Process

1. **Context Building**: Combines issue details, location info, and traffic data
2. **Gemini AI Analysis**: Uses structured prompts to analyze and score each factor
3. **Validation**: Ensures scores are within valid ranges and formula is correctly applied
4. **Fallback Scoring**: Rule-based scoring when AI analysis fails

### Traffic Data Integration

1. **Geocoding**: Convert addresses to coordinates using HERE Geocoding API
2. **Traffic Flow**: Fetch real-time traffic data using HERE Traffic API
3. **Road Classification**: Determine road importance (primary/secondary/tertiary/residential)
4. **Volume Estimation**: Calculate traffic volume based on flow patterns

## Error Handling

The system includes comprehensive error handling:

- **API Failures**: Graceful fallback to rule-based scoring
- **Invalid Input**: Clear validation messages
- **Rate Limiting**: Delays between requests to avoid API limits
- **Background Processing**: Non-blocking priority calculation

## Performance Considerations

- **Asynchronous Processing**: Priority calculation doesn't block ticket creation
- **Caching**: Avoids recalculation within 24-hour windows
- **Batch Processing**: Efficient handling of large ticket datasets
- **Rate Limiting**: Respects API quotas and limits

## Monitoring and Maintenance

### Logs to Monitor

- Priority calculation errors
- API failures and fallback usage
- Scoring accuracy and distribution
- Performance metrics

### Regular Maintenance

- Monitor API usage and quotas
- Review and update scoring criteria
- Validate AI model performance
- Update traffic data sources as needed

## Extending the System

### Adding New Factors

To add new scoring factors:

1. Update the `PriorityScoreInput` and `PriorityScoreOutput` interfaces
2. Modify the Gemini AI prompt to include the new factor
3. Update the weighted formula calculation
4. Extend the database schema with new fields

### Custom Scoring Rules

Implement custom scoring rules in the `fallbackScoring` method for specific issue types or locations.

### Integration Points

- **Notification System**: Trigger alerts for high-priority issues
- **Dashboard**: Display priority scores and trends
- **Mobile App**: Show priority levels to citizens
- **Analytics**: Track scoring effectiveness and outcomes
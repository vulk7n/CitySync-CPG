import { NextRequest, NextResponse } from 'next/server';
import { PriorityScoringService, PriorityScoreInput } from '@/lib/priority-scoring';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate required fields
    const requiredFields = ['title', 'description', 'category', 'location'];
    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json(
          { error: `Missing required field: ${field}` },
          { status: 400 }
        );
      }
    }

    // Validate category
    const validCategories = ['Pothole', 'Graffiti', 'Broken Streetlight', 'Trash Overflow', 'Other'];
    if (!validCategories.includes(body.category)) {
      return NextResponse.json(
        { error: `Invalid category. Must be one of: ${validCategories.join(', ')}` },
        { status: 400 }
      );
    }

    // Prepare input for priority scoring
    const scoreInput: PriorityScoreInput = {
      title: body.title,
      description: body.description,
      category: body.category,
      location: body.location,
      address: body.address,
      photoUrl: body.photoUrl,
      upvoteCount: body.upvoteCount || 0,
      duplicateReportsCount: body.duplicateReportsCount || 0,
      commentsCount: body.commentsCount || 0,
      city: body.city,
      pincode: body.pincode
    };

    // Calculate priority score
    const scoringService = new PriorityScoringService();
    const priorityScore = await scoringService.calculatePriorityScore(scoreInput);

    return NextResponse.json(priorityScore);

  } catch (error) {
    console.error('Error in priority-score API:', error);

    // Handle specific error types
    if (error instanceof Error) {
      if (error.message.includes('GEMINI_API_KEY') || error.message.includes('HERE_API_KEY')) {
        return NextResponse.json(
          { error: 'API configuration error. Please check environment variables.' },
          { status: 500 }
        );
      }
      
      if (error.message.includes('JSON')) {
        return NextResponse.json(
          { error: 'Failed to parse AI response. Please try again.' },
          { status: 500 }
        );
      }
    }

    return NextResponse.json(
      { error: 'Internal server error while calculating priority score' },
      { status: 500 }
    );
  }
}

// GET endpoint for testing with sample data
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const test = searchParams.get('test');

  if (test === 'sample') {
    try {
      const sampleInput: PriorityScoreInput = {
        title: 'Large pothole on Main Street',
        description: 'Deep pothole approximately 3 feet wide and 8 inches deep causing vehicles to swerve into oncoming traffic. Located near the school crossing.',
        category: 'Pothole',
        location: 'Main Street near Lincoln Elementary School',
        address: '123 Main Street, Downtown',
        upvoteCount: 15,
        duplicateReportsCount: 3,
        commentsCount: 8,
        city: 'Springfield',
        photoUrl: 'https://example.com/pothole.jpg'
      };

      const scoringService = new PriorityScoringService();
      const priorityScore = await scoringService.calculatePriorityScore(sampleInput);

      return NextResponse.json({
        sample_input: sampleInput,
        result: priorityScore
      });

    } catch (error) {
      console.error('Error in sample test:', error);
      return NextResponse.json(
        { error: 'Failed to run sample test' },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({
    message: 'Priority Scoring API',
    endpoints: {
      'POST /api/priority-score': 'Calculate priority score for a civic issue',
      'GET /api/priority-score?test=sample': 'Test with sample data'
    },
    required_fields: ['title', 'description', 'category', 'location'],
    optional_fields: ['address', 'photoUrl', 'upvoteCount', 'duplicateReportsCount', 'commentsCount', 'city', 'pincode'],
    valid_categories: ['Pothole', 'Graffiti', 'Broken Streetlight', 'Trash Overflow', 'Other']
  });
}
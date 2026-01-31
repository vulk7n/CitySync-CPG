/**
 * Test script for Priority Scoring API endpoint
 * Usage: node scripts/test-priority-api.js
 * 
 * Make sure your Next.js server is running: npm run dev
 */

import fetch from 'node-fetch';

const API_BASE_URL = 'http://localhost:9002';

async function testPriorityAPI() {
  console.log('🎯 Testing Priority Scoring API...\n');

  // Test 1: GET endpoint info
  console.log('📋 Test 1: API Info');
  await testGetEndpoint();

  // Test 2: Sample test endpoint
  console.log('\n🧪 Test 2: Sample Test');
  await testSampleEndpoint();

  // Test 3: POST endpoint with custom data
  console.log('\n📊 Test 3: Custom Priority Calculation');
  await testCustomPriorityCalculation();

  console.log('\n🎉 Priority API tests completed!');
}

async function testGetEndpoint() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/priority-score`);
    const data = await response.json();
    
    if (response.ok) {
      console.log('✅ API info retrieved successfully!');
      console.log('   Available endpoints:');
      Object.entries(data.endpoints || {}).forEach(([endpoint, description]) => {
        console.log(`     ${endpoint}: ${description}`);
      });
    } else {
      console.error('❌ Failed to get API info:', data);
    }
  } catch (error) {
    console.error('❌ API info test failed:', error.message);
  }
}

async function testSampleEndpoint() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/priority-score?test=sample`);
    const data = await response.json();
    
    if (response.ok) {
      console.log('✅ Sample test completed successfully!');
      console.log('   Sample input:', data.sample_input?.title);
      console.log('   Priority score:', data.result?.priority_score);
      console.log('   Severity:', data.result?.severity_score);
      console.log('   Traffic impact:', data.result?.traffic_impact);
      console.log('   Safety risk:', data.result?.safety_risk_level);
      
      if (data.result?.justification) {
        console.log('   Justifications:');
        Object.entries(data.result.justification).forEach(([key, value]) => {
          console.log(`     ${key}: ${value}`);
        });
      }
    } else {
      console.error('❌ Sample test failed:', data);
    }
  } catch (error) {
    console.error('❌ Sample endpoint test failed:', error.message);
  }
}

async function testCustomPriorityCalculation() {
  try {
    const testIssue = {
      title: 'Dangerous pothole on busy intersection',
      description: 'Large pothole at the intersection of Oak Street and Pine Avenue causing vehicles to swerve dangerously. Several near-miss accidents reported.',
      category: 'Pothole',
      location: 'Oak Street and Pine Avenue intersection',
      address: 'Oak Street & Pine Avenue, Springfield',
      upvoteCount: 25,
      duplicateReportsCount: 5,
      commentsCount: 12,
      city: 'Springfield',
      photoUrl: 'https://example.com/pothole-photo.jpg'
    };

    console.log(`Testing issue: "${testIssue.title}"`);
    
    const response = await fetch(`${API_BASE_URL}/api/priority-score`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testIssue)
    });

    const data = await response.json();
    
    if (response.ok) {
      console.log('✅ Custom priority calculation successful!');
      console.log(`   Final Priority Score: ${data.priority_score}/10`);
      console.log('   Score Breakdown:');
      console.log(`     Severity: ${data.severity_score}/10`);
      console.log(`     Traffic Impact: ${data.traffic_impact}/10`);
      console.log(`     Safety Risk: ${data.safety_risk_level}/10`);
      console.log(`     Community Support: ${data.community_support}/10`);
      console.log(`     Location Importance: ${data.location_importance}/10`);
      
      // Determine priority level
      let priorityLevel = 'Medium';
      if (data.priority_score >= 7.5) priorityLevel = 'High';
      else if (data.priority_score <= 4.0) priorityLevel = 'Low';
      
      console.log(`   Priority Level: ${priorityLevel}`);
      
      if (data.justification) {
        console.log('   AI Justifications:');
        Object.entries(data.justification).forEach(([key, value]) => {
          console.log(`     ${key}: ${value}`);
        });
      }
    } else {
      console.error('❌ Custom priority calculation failed:', data);
    }
  } catch (error) {
    console.error('❌ Custom priority calculation test failed:', error.message);
  }
}

// Test different issue types
async function testMultipleIssueTypes() {
  console.log('\n🔄 Test 4: Multiple Issue Types');
  
  const issueTypes = [
    {
      title: 'Broken streetlight on school route',
      category: 'Broken Streetlight',
      location: 'Elm Street near Elementary School',
      description: 'Street light has been out for 3 weeks, creating safety hazard for children walking to school.',
      upvoteCount: 18
    },
    {
      title: 'Graffiti on community center wall',
      category: 'Graffiti',
      location: 'Community Center, Main Street',
      description: 'Offensive graffiti covering the entire south wall of the community center.',
      upvoteCount: 8
    },
    {
      title: 'Overflowing trash bin in park',
      category: 'Trash Overflow',
      location: 'Central Park, near playground',
      description: 'Trash bin has been overflowing for days, attracting pests and creating unsanitary conditions.',
      upvoteCount: 12
    }
  ];

  for (const issue of issueTypes) {
    try {
      console.log(`\\n   Testing: ${issue.category} - ${issue.title}`);
      
      const response = await fetch(`${API_BASE_URL}/api/priority-score`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(issue)
      });

      if (response.ok) {
        const data = await response.json();
        let priorityLevel = 'Medium';
        if (data.priority_score >= 7.5) priorityLevel = 'High';
        else if (data.priority_score <= 4.0) priorityLevel = 'Low';
        
        console.log(`   ✅ Score: ${data.priority_score}/10 (${priorityLevel})`);
      } else {
        console.log(`   ❌ Failed to calculate priority`);
      }
    } catch (error) {
      console.log(`   ❌ Error: ${error.message}`);
    }
  }
}

// Help message
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`
Priority Scoring API Test Script

Usage:
  node scripts/test-priority-api.js

Prerequisites:
  1. Start your Next.js server: npm run dev
  2. Make sure these environment variables are set:
     - GEMINI_API_KEY
     - HERE_API_KEY

This script will test:
1. API endpoint information
2. Sample test with predefined data
3. Custom priority calculation
4. Multiple issue types

The server should be running on http://localhost:9002
`);
  process.exit(0);
}

// Run tests with multiple issue types
async function runFullTestSuite() {
  await testPriorityAPI();
  await testMultipleIssueTypes();
}

// Check if server is running before starting tests
async function checkServerHealth() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/priority-score`);
    return response.status !== 500; // Any response means server is up
  } catch (error) {
    return false;
  }
}

// Main execution
(async () => {
  console.log('🔍 Checking if Next.js server is running...');
  
  const serverRunning = await checkServerHealth();
  
  if (!serverRunning) {
    console.error('❌ Next.js server is not running!');
    console.log('💡 Please start the server first: npm run dev');
    process.exit(1);
  }
  
  console.log('✅ Server is running, starting tests...\n');
  
  try {
    await runFullTestSuite();
  } catch (error) {
    console.error('💥 Test suite failed:', error);
    process.exit(1);
  }
})();
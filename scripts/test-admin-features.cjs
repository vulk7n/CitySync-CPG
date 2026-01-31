#!/usr/bin/env node

/**
 * Simple test script to verify admin functionality
 * This script tests the basic structure and imports of admin components
 */

const fs = require('fs');
const path = require('path');

console.log('🧪 Testing Admin Features Implementation...\n');

const testResults = [];

function testFileExists(filePath, description) {
  try {
    const fullPath = path.join(process.cwd(), 'src', filePath);
    const exists = fs.existsSync(fullPath);
    testResults.push({
      test: description,
      passed: exists,
      details: exists ? `✅ File exists: ${filePath}` : `❌ File missing: ${filePath}`
    });
  } catch (error) {
    testResults.push({
      test: description,
      passed: false,
      details: `❌ Error checking file: ${error.message}`
    });
  }
}

function testFileContains(filePath, searchText, description) {
  try {
    const fullPath = path.join(process.cwd(), 'src', filePath);
    if (fs.existsSync(fullPath)) {
      const content = fs.readFileSync(fullPath, 'utf8');
      const contains = content.includes(searchText);
      testResults.push({
        test: description,
        passed: contains,
        details: contains 
          ? `✅ Found "${searchText}" in ${filePath}` 
          : `❌ Missing "${searchText}" in ${filePath}`
      });
    } else {
      testResults.push({
        test: description,
        passed: false,
        details: `❌ File not found: ${filePath}`
      });
    }
  } catch (error) {
    testResults.push({
      test: description,
      passed: false,
      details: `❌ Error reading file: ${error.message}`
    });
  }
}

// Test 1: Core admin files exist
console.log('1. Testing core admin file structure...');
testFileExists('lib/types/user-roles.ts', 'User roles system');
testFileExists('lib/middleware/admin-auth.ts', 'Admin authentication middleware');
testFileExists('components/admin/admin-header.tsx', 'Admin header component');
testFileExists('components/admin/admin-sidebar.tsx', 'Admin sidebar component');
testFileExists('components/admin/user-details-modal.tsx', 'User details modal component');

// Test 2: API routes exist and are protected
console.log('\n2. Testing API routes...');
testFileExists('app/api/admin/users/route.ts', 'Admin users API route');
testFileExists('app/api/admin/users/[id]/route.ts', 'Individual user API route');
testFileExists('app/api/admin/tickets/route.ts', 'Admin tickets API route');
testFileExists('app/api/admin/tickets/[id]/route.ts', 'Individual ticket API route');

// Test 3: Check for middleware implementation
console.log('\n3. Testing middleware implementation...');
testFileExists('middleware.ts', 'Next.js middleware file');
testFileContains('middleware.ts', 'requireAdminAccess', 'Admin access protection in middleware');
testFileContains('lib/middleware/admin-auth.ts', 'createProtectedHandler', 'Protected handler helper');

// Test 4: Check admin pages
console.log('\n4. Testing admin pages...');
testFileExists('app/(admin)/admin/layout.tsx', 'Admin pages layout');
testFileExists('app/(admin)/admin/users/page.tsx', 'Admin users page');
testFileExists('app/(admin)/admin/tickets/page.tsx', 'Admin tickets page');

// Test 5: Check navigation integration
console.log('\n5. Testing navigation integration...');
testFileContains('components/layout/user-nav.tsx', 'hasAdminAccess', 'Admin access in user navigation');
testFileContains('app/(public)/dashboard/layout.tsx', 'canAccessAdminArea', 'Admin link in dashboard navigation');

// Test 6: Check role system implementation
console.log('\n6. Testing role system...');
testFileContains('lib/types/user-roles.ts', 'export const ROLE_PERMISSIONS', 'Roles definition');
testFileContains('lib/types/user-roles.ts', 'hasPermission', 'Permission checking function');
testFileContains('lib/types/user-roles.ts', 'canManageUsers', 'User management permission');
testFileContains('lib/types/user-roles.ts', 'canManageTickets', 'Ticket management permission');

// Display results
console.log('\n📊 Test Results Summary:');
console.log('=' .repeat(50));

const passedTests = testResults.filter(r => r.passed).length;
const totalTests = testResults.length;

testResults.forEach(result => {
  console.log(result.details);
});

console.log('=' .repeat(50));
console.log(`📈 ${passedTests}/${totalTests} tests passed (${Math.round(passedTests/totalTests*100)}%)`);

if (passedTests === totalTests) {
  console.log('🎉 All tests passed! Admin features appear to be implemented correctly.');
} else {
  console.log('⚠️  Some tests failed. Please check the missing files or features.');
}

console.log('\n🔍 Manual testing recommendations:');
console.log('1. Test admin login with different user roles');
console.log('2. Verify middleware redirects unauthorized users');
console.log('3. Test user management CRUD operations');
console.log('4. Test ticket assignment and status updates');
console.log('5. Verify admin navigation links appear for authorized users');
console.log('6. Test API endpoint protection with different user roles');
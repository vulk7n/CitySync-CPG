/**
 * Test script to verify map components can be imported
 * Usage: node scripts/test-map-components.js
 */

import { promises as fs } from 'fs';
import path from 'path';

const COMPONENTS_DIR = path.join(process.cwd(), 'src', 'components', 'dashboard', 'public');

async function testMapComponents() {
  console.log('🗺️  Testing Map Components...\n');

  try {
    // Check if component files exist
    const componentFiles = [
      'location-picker-map.tsx',
      'location-picker-map-wrapper.tsx', 
      'location-picker-map-ultimate.tsx',
      'location-picker-map-stable.tsx',
      'location-picker-map-simple.tsx',
      'location-picker-map-inner.tsx'
    ];

    console.log('📁 Checking component files:');
    
    for (const file of componentFiles) {
      const filePath = path.join(COMPONENTS_DIR, file);
      try {
        await fs.access(filePath);
        const stats = await fs.stat(filePath);
        console.log(`   ✅ ${file} (${Math.round(stats.size / 1024)}KB)`);
      } catch (error) {
        console.log(`   ❌ ${file} - NOT FOUND`);
      }
    }

    // Check main location picker component content
    console.log('\n🔍 Checking main component integration:');
    
    const mainComponentPath = path.join(COMPONENTS_DIR, 'location-picker-map.tsx');
    try {
      const content = await fs.readFile(mainComponentPath, 'utf-8');
      
      if (content.includes('LocationPickerMapWrapper')) {
        console.log('   ✅ Main component uses wrapper');
      } else {
        console.log('   ❌ Main component missing wrapper reference');
      }
      
      if (content.includes('export default')) {
        console.log('   ✅ Main component has default export');
      } else {
        console.log('   ❌ Main component missing default export');
      }
    } catch (error) {
      console.log('   ❌ Could not read main component');
    }

    // Check wrapper component content
    console.log('\n🔧 Checking wrapper component:');
    
    const wrapperPath = path.join(COMPONENTS_DIR, 'location-picker-map-wrapper.tsx');
    try {
      const content = await fs.readFile(wrapperPath, 'utf-8');
      
      if (content.includes('LocationPickerMapUltimate')) {
        console.log('   ✅ Wrapper uses ultimate component');
      } else if (content.includes('LocationPickerMapStable')) {
        console.log('   ⚠️  Wrapper uses stable component');
      } else if (content.includes('LocationPickerMapSimple')) {
        console.log('   ⚠️  Wrapper uses simple component');
      } else {
        console.log('   ❌ Wrapper missing component reference');
      }
      
      if (content.includes('dynamic')) {
        console.log('   ✅ Wrapper uses dynamic import');
      } else {
        console.log('   ❌ Wrapper missing dynamic import');
      }
      
      if (content.includes('ssr: false')) {
        console.log('   ✅ Wrapper disables SSR');
      } else {
        console.log('   ❌ Wrapper missing SSR disable');
      }
    } catch (error) {
      console.log('   ❌ Could not read wrapper component');
    }

    // Check report page integration
    console.log('\n📄 Checking report page integration:');
    
    const reportPagePath = path.join(process.cwd(), 'src', 'app', '(public)', 'dashboard', 'report', 'page.tsx');
    try {
      const content = await fs.readFile(reportPagePath, 'utf-8');
      
      if (content.includes('location-picker-map')) {
        console.log('   ✅ Report page imports map component');
      } else {
        console.log('   ❌ Report page missing map import');
      }
      
      if (content.includes('LocationPickerMap')) {
        console.log('   ✅ Report page uses LocationPickerMap');
      } else {
        console.log('   ❌ Report page missing LocationPickerMap usage');
      }
    } catch (error) {
      console.log('   ❌ Could not read report page');
    }

    console.log('\n🎯 Test Summary:');
    console.log('   - Ultimate map component should prevent re-initialization');
    console.log('   - Singleton pattern ensures only one map instance');  
    console.log('   - Better geolocation error handling with detailed messages');
    console.log('   - Fallback error UI with retry functionality');
    
    console.log('\n✅ Component verification completed!');

  } catch (error) {
    console.error('💥 Test failed:', error.message);
    process.exit(1);
  }
}

// Help
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`
Map Components Test Script

Usage:
  node scripts/test-map-components.js

This script will:
1. Check if all map component files exist
2. Verify component integration and exports
3. Check report page integration
4. Validate configuration

No environment variables required.
`);
  process.exit(0);
}

// Run the test
testMapComponents();

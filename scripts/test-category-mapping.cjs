/**
 * Test script to verify category mapping matches Appwrite schema
 */

// Helper function to map to the schema-compliant category values (copied from database.ts)
function mapCategory(category) {
    const mapping = {
        'Pothole': 'pothole',
        'Graffiti': 'graffiti',
        'Broken Streetlight': 'brokenstreetlight',
        'Trash Overflow': 'trashoverflow',
        'Other': 'others'
    };
    // Ensure we handle case-insensitivity from AI and map to lowercase enum
    const key = Object.keys(mapping).find(k => k.toLowerCase() === category.toLowerCase());
    return key ? mapping[key] : category.toLowerCase().replace(/\s/g, '');
}

console.log('🧪 Testing category mappings...\n');

const testCategories = [
    'Pothole',
    'Graffiti', 
    'Broken Streetlight',
    'Trash Overflow',
    'Other'
];

console.log('Expected Appwrite enum values: graffiti, trashoverflow, brokenstreetlight, pothole, others\n');

testCategories.forEach(category => {
    const mapped = mapCategory(category);
    console.log(`"${category}" → "${mapped}"`);
});

console.log('\n✅ Category mapping test completed!');
console.log('ℹ️  Make sure the mapped values match your Appwrite collection schema.');
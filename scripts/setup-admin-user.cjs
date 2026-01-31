/**
 * Script to create admin user and set up role-based system
 * Usage: node scripts/setup-admin-user.cjs
 */

const { Client, Users, Account } = require('node-appwrite');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config({ path: '.env.local' });

async function setupAdminUser() {
  try {
    console.log('🚀 Setting up admin user and role system...');

    // Initialize Appwrite admin client
    const client = new Client();
    client
      .setEndpoint(process.env.APPWRITE_ENDPOINT)
      .setProject(process.env.APPWRITE_PROJECT_ID)
      .setKey(process.env.APPWRITE_API_KEY);

    const users = new Users(client);
    
    const adminEmail = 'admin@cpg.in';
    const adminPassword = '12341234';
    const adminName = 'CitySync Administrator';

    // Check if admin user already exists
    console.log('🔍 Checking if admin user already exists...');
    
    try {
      const allUsers = await users.list();
      const existingAdmin = allUsers.users.find(user => user.email === adminEmail);
      
      if (existingAdmin) {
        console.log('👤 Admin user already exists, updating role...');
        
        // Update existing user's preferences to include admin role
        await users.updatePrefs(existingAdmin.$id, {
          ...existingAdmin.prefs,
          role: 'admin',
          firstName: 'CitySync',
          lastName: 'Administrator',
          department: 'System Administration'
        });
        
        console.log(`✅ Updated existing admin user: ${existingAdmin.$id}`);
      } else {
        console.log('👨‍💼 Creating new admin user...');
        
        // Create admin user
        const adminUser = await users.create(
          'unique()',
          adminEmail,
          undefined, // phone
          adminPassword,
          adminName
        );

        // Set admin preferences
        await users.updatePrefs(adminUser.$id, {
          role: 'admin',
          firstName: 'CitySync',
          lastName: 'Administrator',
          department: 'System Administration',
          city: 'Bengaluru',
          pincode: '560001'
        });

        console.log(`✅ Created new admin user: ${adminUser.$id}`);
        console.log(`📧 Email: ${adminEmail}`);
        console.log(`🔑 Password: ${adminPassword}`);
      }
    } catch (error) {
      console.error('❌ Error handling admin user:', error.message);
      throw error;
    }

    // Update existing users to have 'public' role if they don't have a role
    console.log('🔄 Updating existing users to have default roles...');
    
    try {
      const allUsers = await users.list();
      let updatedCount = 0;
      
      for (const user of allUsers.users) {
        if (user.email === adminEmail) {
          continue; // Skip admin user
        }
        
        const currentPrefs = user.prefs || {};
        
        // If user doesn't have a role, set to 'public'
        if (!currentPrefs.role) {
          await users.updatePrefs(user.$id, {
            ...currentPrefs,
            role: 'public'
          });
          updatedCount++;
          
          // Add small delay to avoid rate limiting
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }
      
      console.log(`✅ Updated ${updatedCount} existing users with default 'public' role`);
    } catch (error) {
      console.error('⚠️  Warning: Could not update all existing users:', error.message);
    }

    console.log('🎉 Admin user setup completed successfully!');
    console.log('\n📋 Admin Login Credentials:');
    console.log(`   Email: ${adminEmail}`);
    console.log(`   Password: ${adminPassword}`);
    console.log('\n🔐 Admin Capabilities:');
    console.log('   • Manage all users and roles');
    console.log('   • View and update all tickets');
    console.log('   • Assign tickets to responders');
    console.log('   • Access admin dashboard');
    console.log('   • Change ticket status and priority');

  } catch (error) {
    console.error('💥 Setup failed:', error.message);
    process.exit(1);
  }
}

// Usage examples and help
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`
Admin User Setup Script

Usage:
  node scripts/setup-admin-user.cjs

Environment Variables Required:
  - APPWRITE_ENDPOINT
  - APPWRITE_PROJECT_ID  
  - APPWRITE_API_KEY

This script will:
1. Create admin@cpg.in user with password 12341234
2. Set admin role and permissions
3. Update existing users to have default 'public' role
4. Prepare the system for role-based access control
`);
  process.exit(0);
}

// Run the script
if (require.main === module) {
  setupAdminUser();
}
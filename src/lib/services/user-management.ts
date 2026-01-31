// Server-side imports
import { Client as ServerClient, Users, Account as ServerAccount } from 'node-appwrite';
import type { Models } from 'appwrite';
import { UserRole, UserWithRole, getRoleFromPrefs } from '@/lib/types/user-roles';

// Server-side client for admin operations
let adminClient: ServerClient | null = null;
let adminUsers: Users | null = null;

function getAdminClient() {
  if (!adminClient) {
    adminClient = new ServerClient()
      .setEndpoint(process.env.APPWRITE_ENDPOINT!)
      .setProject(process.env.APPWRITE_PROJECT_ID!)
      .setKey(process.env.APPWRITE_API_KEY!);
    
    adminUsers = new Users(adminClient);
  }
  return { client: adminClient, users: adminUsers! };
}

// Client-side services (for frontend use)
export class UserManagementService {
  private account: any; // We'll import client-side Account when needed

  constructor(client: any) {
    // This will use client-side Appwrite
    const { Account } = require('appwrite');
    this.account = new Account(client);
  }

  /**
   * Get current user with role information
   */
  async getCurrentUser(): Promise<UserWithRole | null> {
    try {
      const user = await this.account.get();
      return {
        ...user,
        role: getRoleFromPrefs(user.prefs),
        profile: user.prefs as any
      };
    } catch (error) {
      console.error('Error fetching current user:', error);
      return null;
    }
  }

  /**
   * Update user preferences (role and profile)
   */
  async updateUserPrefs(prefs: Record<string, any>): Promise<void> {
    try {
      await this.account.updatePrefs(prefs);
    } catch (error) {
      console.error('Error updating user preferences:', error);
      throw new Error('Failed to update user preferences');
    }
  }
}

// Server-side admin functions (for API routes)
export async function getAllUsers(): Promise<UserWithRole[]> {
  try {
    const { users } = getAdminClient();
    const result = await users.list();
    
    return result.users.map(user => ({
      ...user,
      role: getRoleFromPrefs(user.prefs),
      profile: user.prefs as any
    }));
  } catch (error) {
    console.error('Error fetching all users:', error);
    throw new Error('Failed to fetch users');
  }
}

export async function getUserById(userId: string): Promise<UserWithRole | null> {
  try {
    const { users } = getAdminClient();
    const user = await users.get(userId);
    
    return {
      ...user,
      role: getRoleFromPrefs(user.prefs),
      profile: user.prefs as any
    };
  } catch (error) {
    console.error(`Error fetching user ${userId}:`, error);
    return null;
  }
}

export async function updateUserRole(userId: string, role: UserRole): Promise<void> {
  try {
    const { users } = getAdminClient();
    
    // Get current user prefs
    const user = await users.get(userId);
    const currentPrefs = user.prefs || {};
    
    // Update with new role
    await users.updatePrefs(userId, {
      ...currentPrefs,
      role
    });
  } catch (error) {
    console.error(`Error updating role for user ${userId}:`, error);
    throw new Error('Failed to update user role');
  }
}

export async function updateUserProfile(
  userId: string, 
  profileData: {
    firstName?: string;
    lastName?: string;
    phone?: string;
    address?: string;
    city?: string;
    pincode?: string;
    department?: string;
    employeeId?: string;
  }
): Promise<void> {
  try {
    const { users } = getAdminClient();
    
    // Get current user prefs
    const user = await users.get(userId);
    const currentPrefs = user.prefs || {};
    
    // Update with new profile data
    await users.updatePrefs(userId, {
      ...currentPrefs,
      ...profileData
    });
  } catch (error) {
    console.error(`Error updating profile for user ${userId}:`, error);
    throw new Error('Failed to update user profile');
  }
}

export async function updateUserStatus(userId: string, status: boolean): Promise<void> {
  try {
    const { users } = getAdminClient();
    await users.updateStatus(userId, status);
  } catch (error) {
    console.error(`Error updating status for user ${userId}:`, error);
    throw new Error('Failed to update user status');
  }
}

export async function createUser(
  email: string,
  password: string,
  name: string,
  role: UserRole = 'public'
): Promise<Models.User<Models.Preferences>> {
  try {
    const { users } = getAdminClient();
    
    const user = await users.create(
      'unique()', 
      email, 
      undefined, // phone (optional)
      password, 
      name
    );

    // Set initial preferences with role
    await users.updatePrefs(user.$id, {
      role,
      firstName: name.split(' ')[0] || '',
      lastName: name.split(' ').slice(1).join(' ') || ''
    });

    return user;
  } catch (error) {
    console.error('Error creating user:', error);
    throw new Error('Failed to create user');
  }
}

export async function deleteUser(userId: string): Promise<void> {
  try {
    const { users } = getAdminClient();
    await users.delete(userId);
  } catch (error) {
    console.error(`Error deleting user ${userId}:`, error);
    throw new Error('Failed to delete user');
  }
}

// Search and filter functions
export async function searchUsers(query: string): Promise<UserWithRole[]> {
  try {
    const allUsers = await getAllUsers();
    const lowerQuery = query.toLowerCase();
    
    return allUsers.filter(user => 
      user.name.toLowerCase().includes(lowerQuery) ||
      user.email.toLowerCase().includes(lowerQuery) ||
      (user.profile?.firstName?.toLowerCase().includes(lowerQuery)) ||
      (user.profile?.lastName?.toLowerCase().includes(lowerQuery))
    );
  } catch (error) {
    console.error('Error searching users:', error);
    throw new Error('Failed to search users');
  }
}

export async function getUsersByRole(role: UserRole): Promise<UserWithRole[]> {
  try {
    const allUsers = await getAllUsers();
    return allUsers.filter(user => user.role === role);
  } catch (error) {
    console.error(`Error fetching users with role ${role}:`, error);
    throw new Error('Failed to fetch users by role');
  }
}

// Statistics
export async function getUserStats(): Promise<{
  totalUsers: number;
  publicUsers: number;
  responders: number;
  admins: number;
  activeUsers: number;
  inactiveUsers: number;
}> {
  try {
    const allUsers = await getAllUsers();
    
    return {
      totalUsers: allUsers.length,
      publicUsers: allUsers.filter(u => u.role === 'public').length,
      responders: allUsers.filter(u => u.role === 'responder').length,
      admins: allUsers.filter(u => u.role === 'admin').length,
      activeUsers: allUsers.filter(u => u.status).length,
      inactiveUsers: allUsers.filter(u => !u.status).length,
    };
  } catch (error) {
    console.error('Error fetching user stats:', error);
    throw new Error('Failed to fetch user statistics');
  }
}
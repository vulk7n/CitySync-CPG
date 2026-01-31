import type { Models } from 'appwrite';

// User role types
export type UserRole = 'public' | 'responder' | 'admin';

// Extended user interface with role information
export interface UserWithRole extends Models.User<Models.Preferences> {
  role?: UserRole;
  profile?: {
    firstName?: string;
    lastName?: string;
    phone?: string;
    address?: string;
    city?: string;
    pincode?: string;
    department?: string; // For responders
    employeeId?: string; // For responders
  };
}

// Role permissions
export const ROLE_PERMISSIONS = {
  public: {
    canCreateTickets: true,
    canVoteOnTickets: true,
    canViewCommunity: true,
    canManageUsers: false,
    canManageTickets: false,
    canAccessAdmin: false,
  },
  responder: {
    canCreateTickets: true,
    canVoteOnTickets: true,
    canViewCommunity: true,
    canManageUsers: false,
    canManageTickets: true,
    canAccessAdmin: true,
    canUpdateTicketStatus: true,
    canAssignTickets: false,
  },
  admin: {
    canCreateTickets: true,
    canVoteOnTickets: true,
    canViewCommunity: true,
    canManageUsers: true,
    canManageTickets: true,
    canAccessAdmin: true,
    canUpdateTicketStatus: true,
    canAssignTickets: true,
    canChangeUserRoles: true,
  }
} as const;

// Role display information
export const ROLE_INFO = {
  public: {
    label: 'Public User',
    description: 'Can report issues and participate in community voting',
    color: 'bg-blue-100 text-blue-800',
    icon: '👤'
  },
  responder: {
    label: 'Responder',
    description: 'Government employee who can respond to and update tickets',
    color: 'bg-green-100 text-green-800',
    icon: '🚨'
  },
  admin: {
    label: 'Administrator',
    description: 'Full system access including user and ticket management',
    color: 'bg-red-100 text-red-800',
    icon: '⚙️'
  }
} as const;

// Helper functions
export function hasPermission(userRole: UserRole | undefined, permission: keyof typeof ROLE_PERMISSIONS.admin): boolean {
  if (!userRole) return false;
  return ROLE_PERMISSIONS[userRole][permission] || false;
}

export function isAdmin(userRole: UserRole | undefined): boolean {
  return userRole === 'admin';
}

export function isResponder(userRole: UserRole | undefined): boolean {
  return userRole === 'responder' || userRole === 'admin';
}

export function canAccessAdminArea(userRole: UserRole | undefined): boolean {
  return userRole === 'admin' || userRole === 'responder';
}

export function getRoleFromPrefs(prefs: Models.Preferences): UserRole {
  return (prefs.role as UserRole) || 'public';
}
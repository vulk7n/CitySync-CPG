# Admin System Documentation

## Overview

This document describes the comprehensive admin dashboard and user management system implemented for CitySync. The system provides role-based access control, user management, and ticket administration capabilities.

## System Architecture

### 1. Role-Based Access Control

#### User Roles
- **Public User**: Can report issues and participate in community voting
- **Responder**: Government employees who can respond to and update tickets
- **Admin**: Full system access including user and ticket management

#### Permissions
Each role has specific permissions defined in `src/lib/types/user-roles.ts`:

```typescript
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
    // Can manage tickets but not users
    canManageTickets: true,
    canAccessAdmin: true,
    canUpdateTicketStatus: true,
    canAssignTickets: false,
  },
  admin: {
    // Full permissions
    canManageUsers: true,
    canManageTickets: true,
    canAccessAdmin: true,
    canChangeUserRoles: true,
    canAssignTickets: true,
  }
}
```

### 2. Authentication & Authorization

#### Middleware Protection
- `src/middleware.ts` - Next.js middleware for page-level protection
- `src/lib/middleware/admin-auth.ts` - Custom middleware for API route protection

#### Features
- **Page Protection**: Admin pages redirect unauthorized users
- **API Protection**: All admin API routes require appropriate permissions
- **Token-based Auth**: Uses NextAuth.js JWT tokens
- **Role Verification**: Checks user roles against required permissions

### 3. Admin Dashboard

#### Main Features
- **User Management**: Create, read, update, delete users
- **Role Management**: Assign roles to users
- **Ticket Management**: View, filter, assign, and update tickets
- **Statistics Dashboard**: Overview of system metrics

#### Components
- `src/components/admin/admin-layout.tsx` - Main admin layout
- `src/components/admin/admin-sidebar.tsx` - Navigation sidebar
- `src/components/admin/admin-header.tsx` - Admin header with user info
- `src/components/admin/users-management.tsx` - User management interface
- `src/components/admin/user-details-modal.tsx` - User editing modal
- `src/components/admin/admin-ticket-actions.tsx` - Ticket management actions

## API Routes

### User Management
- `GET /api/admin/users` - List users with filtering and search
- `POST /api/admin/users` - Create new user
- `GET /api/admin/users/[id]` - Get user details
- `PATCH /api/admin/users/[id]` - Update user (role, status, profile)
- `DELETE /api/admin/users/[id]` - Delete user

### Ticket Management
- `GET /api/admin/tickets` - List tickets with filtering and stats
- `GET /api/admin/tickets/[id]` - Get ticket details
- `PATCH /api/admin/tickets/[id]` - Update ticket status, priority, assignment

## Pages

### Admin Pages
- `/admin` - Main admin dashboard
- `/admin/users` - User management page
- `/admin/tickets` - Ticket management page

### Access Control
All admin pages are protected by middleware and require appropriate roles.

## Navigation Integration

### Dashboard Navigation
The main dashboard navigation (`src/app/(public)/dashboard/layout.tsx`) automatically shows an "Admin Panel" link for users with admin or responder roles.

### User Dropdown Menu
The user navigation dropdown (`src/components/layout/user-nav.tsx`) includes an "Admin Panel" option for authorized users.

## Security Features

### 1. Route Protection
- All admin pages require authentication and appropriate roles
- Unauthorized users are redirected to login or dashboard

### 2. API Security
- All admin API routes use protected handlers
- Permission checks on every request
- Proper error handling and status codes

### 3. Self-Protection
- Users cannot delete their own accounts
- Role changes require admin permissions
- Audit trail for sensitive operations

## Testing

### Automated Tests
Run the test suite with:
```bash
node scripts/test-admin-features.cjs
```

### Manual Testing Checklist

1. **Authentication**
   - [ ] Admin users can access admin pages
   - [ ] Public users are redirected from admin pages
   - [ ] API routes reject unauthorized requests

2. **User Management**
   - [ ] Create new users with different roles
   - [ ] Update user profiles and roles
   - [ ] Delete users (except self)
   - [ ] Search and filter functionality

3. **Ticket Management**
   - [ ] View tickets with filtering
   - [ ] Update ticket status and priority
   - [ ] Assign tickets to responders
   - [ ] Add update notes to tickets

4. **Navigation**
   - [ ] Admin links appear for authorized users
   - [ ] Admin links hidden for public users
   - [ ] Proper navigation between admin sections

## Deployment Considerations

### Environment Variables
Ensure NextAuth.js is properly configured:
- `NEXTAUTH_SECRET`
- `NEXTAUTH_URL`

### Database Permissions
Admin users need elevated permissions in the database for user management operations.

### Performance
- User and ticket lists are paginated
- Search functionality is optimized
- Proper indexing on role and status fields recommended

## Future Enhancements

### Planned Features
1. **Audit Logging**: Track all admin actions
2. **Bulk Operations**: Bulk user and ticket updates
3. **Advanced Reporting**: Analytics and insights
4. **Email Notifications**: Notify users of role changes
5. **Ticket Assignment**: Automated assignment based on location/category

### Scalability
- Consider implementing caching for user lists
- Add background job processing for bulk operations
- Implement rate limiting for admin API endpoints

## Support

For questions or issues with the admin system:
1. Check the test results for system health
2. Review the manual testing checklist
3. Examine logs for authentication or permission errors
4. Verify user roles are correctly assigned in the database
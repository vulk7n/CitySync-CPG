"use client";

import { useState, useEffect } from 'react';
import { UserRole, UserWithRole, ROLE_INFO, hasPermission } from '@/lib/types/user-roles';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { toast } from '@/hooks/use-toast';
import { 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  Building, 
  IdCard, 
  Calendar,
  Shield,
  ShieldCheck,
  Save,
  X,
  AlertTriangle
} from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { adminFetch } from '@/lib/admin-api';

interface UserDetailsModalProps {
  user: UserWithRole | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUserUpdated?: () => void;
  currentUserRole?: UserRole;
}

export function UserDetailsModal({ 
  user, 
  open, 
  onOpenChange, 
  onUserUpdated,
  currentUserRole 
}: UserDetailsModalProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    address: '',
    city: '',
    pincode: '',
    department: '',
    employeeId: '',
    role: 'public' as UserRole,
    status: true
  });

  // Initialize form data when user changes
  useEffect(() => {
    if (user) {
      setFormData({
        firstName: user.profile?.firstName || '',
        lastName: user.profile?.lastName || '',
        phone: user.profile?.phone || '',
        address: user.profile?.address || '',
        city: user.profile?.city || '',
        pincode: user.profile?.pincode || '',
        department: user.profile?.department || '',
        employeeId: user.profile?.employeeId || '',
        role: user.role || 'public',
        status: user.status
      });
    }
  }, [user]);

  const canEditRole = hasPermission(currentUserRole, 'canChangeUserRoles');
  const canEditProfile = hasPermission(currentUserRole, 'canManageUsers');

  const handleSave = async () => {
    if (!user) return;

    setLoading(true);
    try {
      // Update profile data
      if (canEditProfile) {
        const profileResponse = await adminFetch(`/api/admin/users/${user.$id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            action: 'update-profile',
            firstName: formData.firstName,
            lastName: formData.lastName,
            phone: formData.phone,
            address: formData.address,
            city: formData.city,
            pincode: formData.pincode,
            department: formData.department,
            employeeId: formData.employeeId,
          })
        });

        if (!profileResponse.ok) {
          throw new Error('Failed to update profile');
        }
      }

      // Update role if changed and user has permission
      if (canEditRole && formData.role !== user.role) {
        const roleResponse = await adminFetch(`/api/admin/users/${user.$id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            action: 'update-role',
            role: formData.role
          })
        });

        if (!roleResponse.ok) {
          throw new Error('Failed to update role');
        }
      }

      // Update status if changed and user has permission
      if (canEditProfile && formData.status !== user.status) {
        const statusResponse = await adminFetch(`/api/admin/users/${user.$id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            action: 'update-status',
            status: formData.status
          })
        });

        if (!statusResponse.ok) {
          throw new Error('Failed to update status');
        }
      }

      toast({
        title: "Success",
        description: "User details updated successfully",
      });

      onUserUpdated?.();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error updating user:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to update user details",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getRoleIcon = (role: UserRole) => {
    switch (role) {
      case 'admin': return <ShieldCheck className="w-4 h-4" />;
      case 'responder': return <Shield className="w-4 h-4" />;
      default: return <User className="w-4 h-4" />;
    }
  };

  if (!user) return null;

  const roleInfo = ROLE_INFO[user.role || 'public'];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
            User Details
          </DialogTitle>
          <DialogDescription>
            View and edit user information, role, and status
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* User Overview */}
          <div className="flex items-center gap-4 p-4 bg-muted/50 rounded-lg">
            <div className="flex items-center justify-center w-12 h-12 bg-primary text-primary-foreground rounded-full">
              <User className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold">{user.name}</h3>
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <Mail className="w-3 h-3" />
                {user.email}
              </p>
              <div className="flex items-center gap-2 mt-1">
                <Badge className={roleInfo.color}>
                  <div className="flex items-center gap-1">
                    {getRoleIcon(user.role || 'public')}
                    {roleInfo.label}
                  </div>
                </Badge>
                <Badge variant={user.status ? 'default' : 'secondary'}>
                  {user.status ? 'Active' : 'Inactive'}
                </Badge>
              </div>
            </div>
            <div className="text-right text-sm text-muted-foreground">
              <p className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                Joined {new Date(user.$createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>

          <Separator />

          {/* Edit Form */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold">Edit User Information</h4>
            
            {!canEditProfile && (
              <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span className="text-sm text-amber-700">
                  You have limited editing permissions
                </span>
              </div>
            )}

            {/* Personal Information */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="firstName">First Name</Label>
                <Input
                  id="firstName"
                  value={formData.firstName}
                  onChange={(e) => setFormData(prev => ({ ...prev, firstName: e.target.value }))}
                  disabled={!canEditProfile}
                />
              </div>
              <div>
                <Label htmlFor="lastName">Last Name</Label>
                <Input
                  id="lastName"
                  value={formData.lastName}
                  onChange={(e) => setFormData(prev => ({ ...prev, lastName: e.target.value }))}
                  disabled={!canEditProfile}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                  disabled={!canEditProfile}
                />
              </div>
              <div>
                <Label htmlFor="pincode">Pincode</Label>
                <Input
                  id="pincode"
                  value={formData.pincode}
                  onChange={(e) => setFormData(prev => ({ ...prev, pincode: e.target.value }))}
                  disabled={!canEditProfile}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="address">Address</Label>
              <Textarea
                id="address"
                value={formData.address}
                onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                disabled={!canEditProfile}
                rows={2}
              />
            </div>

            <div>
              <Label htmlFor="city">City</Label>
              <Input
                id="city"
                value={formData.city}
                onChange={(e) => setFormData(prev => ({ ...prev, city: e.target.value }))}
                disabled={!canEditProfile}
              />
            </div>

            {/* Role-specific fields for responders */}
            {(formData.role === 'responder' || formData.role === 'admin') && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="department">Department</Label>
                  <Input
                    id="department"
                    value={formData.department}
                    onChange={(e) => setFormData(prev => ({ ...prev, department: e.target.value }))}
                    disabled={!canEditProfile}
                    placeholder="e.g., Public Works"
                  />
                </div>
                <div>
                  <Label htmlFor="employeeId">Employee ID</Label>
                  <Input
                    id="employeeId"
                    value={formData.employeeId}
                    onChange={(e) => setFormData(prev => ({ ...prev, employeeId: e.target.value }))}
                    disabled={!canEditProfile}
                    placeholder="e.g., EMP001"
                  />
                </div>
              </div>
            )}

            <Separator />

            {/* Role and Status */}
            <div className="space-y-4">
              <h5 className="font-medium">Role & Status</h5>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="role">User Role</Label>
                  <Select
                    value={formData.role}
                    onValueChange={(value: UserRole) => setFormData(prev => ({ ...prev, role: value }))}
                    disabled={!canEditRole}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="public">
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4" />
                          Public User
                        </div>
                      </SelectItem>
                      <SelectItem value="responder">
                        <div className="flex items-center gap-2">
                          <Shield className="w-4 h-4" />
                          Responder
                        </div>
                      </SelectItem>
                      <SelectItem value="admin">
                        <div className="flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4" />
                          Administrator
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="status" className="flex items-center gap-2">
                    Account Status
                  </Label>
                  <div className="flex items-center space-x-2 mt-2">
                    <Switch
                      id="status"
                      checked={formData.status}
                      onCheckedChange={(checked) => setFormData(prev => ({ ...prev, status: checked }))}
                      disabled={!canEditProfile}
                    />
                    <Label htmlFor="status" className="text-sm">
                      {formData.status ? 'Active' : 'Inactive'}
                    </Label>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              <X className="w-4 h-4 mr-2" />
              Cancel
            </Button>
            <Button 
              onClick={handleSave} 
              disabled={loading || (!canEditProfile && !canEditRole)}
            >
              <Save className="w-4 h-4 mr-2" />
              {loading ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
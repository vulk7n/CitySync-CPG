"use client";

import { useState, useEffect } from 'react';
import { UserRole, UserWithRole, hasPermission } from '@/lib/types/user-roles';
import { Ticket } from '@/lib/database';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { toast } from '@/hooks/use-toast';
import { adminGet, adminFetch } from '@/lib/admin-api';
import {
  UserPlus,
  CheckCircle,
  Clock,
  AlertCircle,
  MessageSquare,
  Save,
  User,
  Shield
} from 'lucide-react';

interface AdminTicketActionsProps {
  ticket: Ticket;
  currentUserRole?: UserRole;
  onTicketUpdated?: () => void;
}

export function AdminTicketActions({ 
  ticket, 
  currentUserRole,
  onTicketUpdated 
}: AdminTicketActionsProps) {
  const [loading, setLoading] = useState(false);
  const [responders, setResponders] = useState<UserWithRole[]>([]);
  const [selectedResponder, setSelectedResponder] = useState<string>('');
  const [newStatus, setNewStatus] = useState<Ticket['status']>(ticket.status);
  const [newPriority, setNewPriority] = useState<Ticket['priority']>(ticket.priority);
  const [updateNote, setUpdateNote] = useState('');

  const canManageTickets = hasPermission(currentUserRole, 'canManageTickets');
  const canAssignTickets = hasPermission(currentUserRole, 'canAssignTickets');

  useEffect(() => {
    if (canAssignTickets) {
      fetchResponders();
    }
  }, [canAssignTickets]);

  const fetchResponders = async () => {
    try {
      const response = await adminGet('/api/admin/users?action=by-role&role=responder');
      if (response.ok) {
        const responderData = await response.json();
        setResponders(responderData);
      }
    } catch (error) {
      console.error('Error fetching responders:', error);
    }
  };

  const handleStatusUpdate = async () => {
    if (!canManageTickets || !updateNote.trim()) {
      toast({
        title: "Error",
        description: "Please provide an update note",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      const response = await adminFetch(`/api/admin/tickets/${ticket.$id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          action: 'update-status',
          status: newStatus,
          priority: newPriority,
          updateNote: updateNote,
          assignedTo: selectedResponder || undefined
        })
      });

      if (response.ok) {
        toast({
          title: "Success",
          description: "Ticket updated successfully",
        });
        setUpdateNote('');
        onTicketUpdated?.();
      } else {
        throw new Error('Failed to update ticket');
      }
    } catch (error: any) {
      console.error('Error updating ticket:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to update ticket",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadgeVariant = (status: Ticket['status']) => {
    switch (status) {
      case 'open': return 'destructive';
      case 'inprogress': return 'default';
      case 'resolved': return 'secondary';
      case 'closed': return 'outline';
      default: return 'default';
    }
  };

  const getStatusIcon = (status: Ticket['status']) => {
    switch (status) {
      case 'open': return <AlertCircle className="w-4 h-4" />;
      case 'inprogress': return <Clock className="w-4 h-4" />;
      case 'resolved': return <CheckCircle className="w-4 h-4" />;
      case 'closed': return <CheckCircle className="w-4 h-4" />;
      default: return <AlertCircle className="w-4 h-4" />;
    }
  };

  const getPriorityColor = (priority: Ticket['priority']) => {
    switch (priority) {
      case 'High': return 'text-red-500';
      case 'Medium': return 'text-yellow-500';
      case 'Low': return 'text-green-500';
      default: return 'text-gray-500';
    }
  };

  if (!canManageTickets && !canAssignTickets) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserPlus className="w-5 h-5" />
          Admin Actions
        </CardTitle>
        <CardDescription>
          Manage ticket status, priority, and assignment
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Current Status Overview */}
        <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Current Status:</span>
            <Badge variant={getStatusBadgeVariant(ticket.status)} className="capitalize">
              {getStatusIcon(ticket.status)}
              <span className="ml-1">{ticket.status}</span>
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Priority:</span>
            <span className={`text-sm font-medium ${getPriorityColor(ticket.priority)}`}>
              {ticket.priority}
              {ticket.priorityScore && (
                <span className="ml-1">({ticket.priorityScore.toFixed(1)})</span>
              )}
            </span>
          </div>
        </div>

        <Separator />

        {/* Assignment Section */}
        {canAssignTickets && (
          <div className="space-y-3">
            <Label className="text-sm font-medium flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Assign to Responder
            </Label>
            <Select value={selectedResponder} onValueChange={setSelectedResponder}>
              <SelectTrigger>
                <SelectValue placeholder="Select a responder..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Unassigned
                  </div>
                </SelectItem>
                {responders.map((responder) => (
                  <SelectItem key={responder.$id} value={responder.$id}>
                    <div className="flex items-center gap-2">
                      <Shield className="w-4 h-4" />
                      {responder.name}
                      <span className="text-xs text-muted-foreground">
                        ({responder.profile?.department || 'No department'})
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Status and Priority Updates */}
        {canManageTickets && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="status">Update Status</Label>
              <Select value={newStatus} onValueChange={(value: Ticket['status']) => setNewStatus(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="open">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-red-500" />
                      Open
                    </div>
                  </SelectItem>
                  <SelectItem value="inprogress">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-blue-500" />
                      In Progress
                    </div>
                  </SelectItem>
                  <SelectItem value="resolved">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      Resolved
                    </div>
                  </SelectItem>
                  <SelectItem value="closed">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-gray-500" />
                      Closed
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="priority">Update Priority</Label>
              <Select value={newPriority} onValueChange={(value: Ticket['priority']) => setNewPriority(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Low">
                    <span className="text-green-600 font-medium">Low Priority</span>
                  </SelectItem>
                  <SelectItem value="Medium">
                    <span className="text-yellow-600 font-medium">Medium Priority</span>
                  </SelectItem>
                  <SelectItem value="High">
                    <span className="text-red-600 font-medium">High Priority</span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {/* Update Note */}
        {canManageTickets && (
          <div className="space-y-2">
            <Label htmlFor="updateNote" className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4" />
              Update Note *
            </Label>
            <Textarea
              id="updateNote"
              value={updateNote}
              onChange={(e) => setUpdateNote(e.target.value)}
              placeholder="Describe the changes or progress made..."
              rows={3}
              required
            />
          </div>
        )}

        {/* Action Button */}
        {canManageTickets && (
          <Button
            onClick={handleStatusUpdate}
            disabled={loading || !updateNote.trim()}
            className="w-full"
          >
            <Save className="w-4 h-4 mr-2" />
            {loading ? 'Updating...' : 'Update Ticket'}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
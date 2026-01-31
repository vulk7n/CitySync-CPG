"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Clipboard, 
  Clock, 
  CheckCircle, 
  AlertTriangle,
  TrendingUp,
  MapPin,
  Calendar,
  Star
} from 'lucide-react';
import Link from 'next/link';

interface DashboardStats {
  assignedTickets: number;
  completedThisMonth: number;
  averageResolutionTime: number;
  currentWorkload: number;
  performanceRating: number;
  urgentTickets: number;
  availableNearby: number;
  hoursWorked: number;
}

interface RecentTicket {
  id: string;
  title: string;
  priority: 'Low' | 'Medium' | 'High';
  status: 'open' | 'inprogress' | 'resolved';
  location: string;
  assignedAt: string;
  dueDate?: string;
}

export default function ResponderDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    assignedTickets: 12,
    completedThisMonth: 28,
    averageResolutionTime: 2.4,
    currentWorkload: 75,
    performanceRating: 4.7,
    urgentTickets: 3,
    availableNearby: 8,
    hoursWorked: 156
  });

  const [recentTickets, setRecentTickets] = useState<RecentTicket[]>([
    {
      id: '1',
      title: 'Broken streetlight on Main St',
      priority: 'High',
      status: 'inprogress',
      location: 'Main St & 2nd Ave',
      assignedAt: '2024-01-15T10:30:00Z',
      dueDate: '2024-01-16T18:00:00Z'
    },
    {
      id: '2',
      title: 'Pothole repair needed',
      priority: 'Medium',
      status: 'open',
      location: 'Oak Street',
      assignedAt: '2024-01-15T14:00:00Z',
      dueDate: '2024-01-18T18:00:00Z'
    },
    {
      id: '3',
      title: 'Graffiti removal',
      priority: 'Low',
      status: 'inprogress',
      location: 'Central Park',
      assignedAt: '2024-01-14T09:00:00Z'
    }
  ]);

  const getPriorityBadge = (priority: RecentTicket['priority']) => {
    switch (priority) {
      case 'High':
        return <Badge className="bg-red-100 text-red-700">High</Badge>;
      case 'Medium':
        return <Badge className="bg-yellow-100 text-yellow-700">Medium</Badge>;
      case 'Low':
        return <Badge className="bg-green-100 text-green-700">Low</Badge>;
    }
  };

  const getStatusBadge = (status: RecentTicket['status']) => {
    switch (status) {
      case 'open':
        return <Badge variant="outline" className="text-red-600">Open</Badge>;
      case 'inprogress':
        return <Badge variant="outline" className="text-blue-600">In Progress</Badge>;
      case 'resolved':
        return <Badge variant="outline" className="text-green-600">Resolved</Badge>;
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const hours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (hours < 1) return 'Just now';
    if (hours === 1) return '1 hour ago';
    if (hours < 24) return `${hours} hours ago`;
    
    const days = Math.floor(hours / 24);
    if (days === 1) return '1 day ago';
    return `${days} days ago`;
  };

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Welcome Back!</h1>
        <p className="text-muted-foreground">
          Here's your work overview for today, {new Date().toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })}
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Assigned Tickets</CardTitle>
            <Clipboard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.assignedTickets}</div>
            <p className="text-xs text-muted-foreground">
              {stats.urgentTickets} urgent
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed This Month</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.completedThisMonth}</div>
            <p className="text-xs text-muted-foreground">
              +12% from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Resolution Time</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.averageResolutionTime}h</div>
            <p className="text-xs text-muted-foreground">
              -0.5h from last week
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Performance Rating</CardTitle>
            <Star className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.performanceRating}/5</div>
            <p className="text-xs text-muted-foreground">
              Based on 45 reviews
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card className="hover:shadow-md transition-shadow cursor-pointer">
          <Link href="/responder/available">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-orange-600" />
                Available Tickets
              </CardTitle>
              <CardDescription>
                {stats.availableNearby} unassigned tickets in your area
              </CardDescription>
            </CardHeader>
          </Link>
        </Card>

        <Card className="hover:shadow-md transition-shadow cursor-pointer">
          <Link href="/responder/map">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-blue-600" />
                Field Map
              </CardTitle>
              <CardDescription>
                View ticket locations and plan your route
              </CardDescription>
            </CardHeader>
          </Link>
        </Card>

        <Card className="hover:shadow-md transition-shadow cursor-pointer">
          <Link href="/responder/schedule">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-green-600" />
                Work Schedule
              </CardTitle>
              <CardDescription>
                Manage your availability and shifts
              </CardDescription>
            </CardHeader>
          </Link>
        </Card>
      </div>

      {/* Recent Tickets */}
      <Card>
        <CardHeader>
          <CardTitle>Your Active Tickets</CardTitle>
          <CardDescription>
            Recently assigned and in-progress tickets
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {recentTickets.map((ticket) => (
              <div
                key={ticket.id}
                className="flex items-center justify-between p-4 rounded-lg border hover:bg-muted/50 transition-colors"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-medium">{ticket.title}</h4>
                    {getPriorityBadge(ticket.priority)}
                    {getStatusBadge(ticket.status)}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    📍 {ticket.location} • Assigned {formatTimeAgo(ticket.assignedAt)}
                  </p>
                  {ticket.dueDate && (
                    <p className="text-sm text-orange-600">
                      Due: {new Date(ticket.dueDate).toLocaleDateString()}
                    </p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/responder/tickets/${ticket.id}`}>
                      View Details
                    </Link>
                  </Button>
                  <Button size="sm" asChild>
                    <Link href={`/responder/tickets/${ticket.id}/update`}>
                      Update Progress
                    </Link>
                  </Button>
                </div>
              </div>
            ))}
          </div>
          
          <div className="mt-4 flex justify-center">
            <Button variant="outline" asChild>
              <Link href="/responder/tickets">View All Tickets</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
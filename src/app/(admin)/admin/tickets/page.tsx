"use client";

import { useState, useEffect } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ListFilter, Search, BarChart3, Clock, AlertCircle, CheckCircle } from "lucide-react"
import { Ticket, getAllTickets } from "@/lib/database"
import Link from "next/link"

function getBadgeVariant(status: Ticket['status']) {
  switch (status) {
    case 'open':
      return 'destructive';
    case 'inprogress':
      return 'default';
    case 'resolved':
      return 'secondary';
    case 'closed':
      return 'outline';
    default:
      return 'default';
  }
}

interface TicketsData {
  tickets: Ticket[];
  pagination: {
    page: number;
    limit: number;
    totalPages: number;
    totalItems: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
  stats: {
    total: number;
    filtered: number;
    byStatus: {
      open: number;
      inprogress: number;
      resolved: number;
      closed: number;
    };
    byPriority: {
      High: number;
      Medium: number;
      Low: number;
    };
  };
}

export default function TicketListPage() {
  const [data, setData] = useState<TicketsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [priorityFilters, setPriorityFilters] = useState<string[]>(['High', 'Medium', 'Low']);

  const fetchTickets = async (status?: string) => {
    try {
      setLoading(true);
      console.log('Fetching tickets directly from database...');
      
      // Get all tickets directly from database
      const allTickets = await getAllTickets();
      console.log('All tickets fetched:', allTickets.length);
      
      // Apply client-side filtering
      let filteredTickets = allTickets;
      
      if (status && status !== 'all') {
        filteredTickets = filteredTickets.filter(ticket => ticket.status === status);
      }
      
      if (searchQuery) {
        const searchLower = searchQuery.toLowerCase();
        filteredTickets = filteredTickets.filter(ticket => 
          ticket.title.toLowerCase().includes(searchLower) ||
          ticket.description?.toLowerCase().includes(searchLower) ||
          ticket.location.toLowerCase().includes(searchLower)
        );
      }
      
      // Sort by creation date (newest first)
      filteredTickets.sort((a, b) => new Date(b.$createdAt).getTime() - new Date(a.$createdAt).getTime());
      
      // Calculate statistics
      const stats = {
        total: allTickets.length,
        filtered: filteredTickets.length,
        byStatus: {
          open: allTickets.filter(t => t.status === 'open').length,
          inprogress: allTickets.filter(t => t.status === 'inprogress').length,
          resolved: allTickets.filter(t => t.status === 'resolved').length,
          closed: allTickets.filter(t => t.status === 'closed').length,
        },
        byPriority: {
          High: allTickets.filter(t => t.priority === 'High').length,
          Medium: allTickets.filter(t => t.priority === 'Medium').length,
          Low: allTickets.filter(t => t.priority === 'Low').length,
        }
      };
      
      // Prepare the response data
      const ticketsData = {
        tickets: filteredTickets,
        pagination: {
          page: 1,
          limit: 50,
          totalPages: 1,
          totalItems: filteredTickets.length,
          hasNextPage: false,
          hasPrevPage: false,
        },
        stats,
      };
      
      console.log('Tickets data prepared:', ticketsData);
      setData(ticketsData);
      
    } catch (error) {
      console.error('Error fetching tickets:', error);
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets(activeTab);
  }, [searchQuery, activeTab]);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };

  const renderTicketRows = (tickets: Ticket[]) => {
    return tickets.map((ticket) => (
      <TableRow key={ticket.$id}>
        <TableCell className="font-medium">
          <Link href={`/admin/tickets/${ticket.$id}`} className="hover:underline text-blue-600">
            {ticket.title}
          </Link>
        </TableCell>
        <TableCell className="capitalize">{ticket.category}</TableCell>
        <TableCell>
          <Badge variant={getBadgeVariant(ticket.status)} className="capitalize">
            {ticket.status === 'open' && <AlertCircle className="w-3 h-3 mr-1" />}
            {ticket.status === 'inprogress' && <Clock className="w-3 h-3 mr-1" />}
            {(ticket.status === 'resolved' || ticket.status === 'closed') && <CheckCircle className="w-3 h-3 mr-1" />}
            {ticket.status}
          </Badge>
        </TableCell>
        <TableCell>
          <span className={`font-medium ${
            ticket.priority === 'High' ? 'text-red-600' :
            ticket.priority === 'Medium' ? 'text-yellow-600' :
            'text-green-600'
          }`}>
            {ticket.priority}
          </span>
          {ticket.priorityScore && (
            <span className="ml-1 text-xs text-muted-foreground">
              ({ticket.priorityScore.toFixed(1)})
            </span>
          )}
        </TableCell>
        <TableCell className="hidden md:table-cell">
          {new Date(ticket.$createdAt).toLocaleDateString()}
        </TableCell>
      </TableRow>
    ));
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-muted animate-pulse rounded" />
        <div className="h-32 bg-muted animate-pulse rounded" />
        <div className="h-64 bg-muted animate-pulse rounded" />
      </div>
    );
  }

  if (!data) {
    return <div>Error loading tickets</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Ticket Management</h1>
        <p className="text-muted-foreground">
          Manage and track all support tickets in the system
        </p>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tickets</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Open</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{data.stats.byStatus.open}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
            <Clock className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{data.stats.byStatus.inprogress}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Resolved</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{data.stats.byStatus.resolved}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <TabsList>
            <TabsTrigger value="all">All ({data.stats.total})</TabsTrigger>
            <TabsTrigger value="open">Open ({data.stats.byStatus.open})</TabsTrigger>
            <TabsTrigger value="inprogress">In Progress ({data.stats.byStatus.inprogress})</TabsTrigger>
            <TabsTrigger value="resolved">Resolved ({data.stats.byStatus.resolved})</TabsTrigger>
          </TabsList>
          
          <div className="flex items-center gap-2 w-full sm:ml-auto sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search tickets..."
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-8"
              />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-9 gap-1">
                  <ListFilter className="h-3.5 w-3.5" />
                  <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                    Priority
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Filter by priority</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuCheckboxItem checked={priorityFilters.includes('High')}>
                  <span className="text-red-600 font-medium">High ({data.stats.byPriority.High})</span>
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem checked={priorityFilters.includes('Medium')}>
                  <span className="text-yellow-600 font-medium">Medium ({data.stats.byPriority.Medium})</span>
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem checked={priorityFilters.includes('Low')}>
                  <span className="text-green-600 font-medium">Low ({data.stats.byPriority.Low})</span>
                </DropdownMenuCheckboxItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {['all', 'open', 'inprogress', 'resolved'].map((tabValue) => (
          <TabsContent key={tabValue} value={tabValue}>
            <Card>
              <CardHeader>
                <CardTitle>Tickets</CardTitle>
                <CardDescription>
                  Showing {data.tickets.length} of {data.stats.filtered} tickets
                  {data.stats.filtered !== data.stats.total && ` (filtered from ${data.stats.total} total)`}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead className="hidden md:table-cell">Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.tickets.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                          No tickets found
                        </TableCell>
                      </TableRow>
                    ) : (
                      renderTicketRows(data.tickets)
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

"use client";

import { useState, useEffect } from "react";
import { account } from "@/lib/appwrite";
import { getTicketsByCity, getUserVote, castVote, type Ticket, type Upvote } from "@/lib/database";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { 
  ChevronUp, 
  ChevronDown, 
  MapPin, 
  Clock, 
  Filter,
  Search,
  TrendingUp,
  Users,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Eye
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import Image from "next/image";

type SortOption = 'popular' | 'recent' | 'status';
type FilterOption = 'all' | 'open' | 'inprogress' | 'resolved';

interface UserPrefs {
  city?: string;
  pincode?: string;
}

interface TicketWithUserVote extends Ticket {
  userVote?: Upvote | null;
}

export default function CommunityPage() {
  const [tickets, setTickets] = useState<TicketWithUserVote[]>([]);
  const [filteredTickets, setFilteredTickets] = useState<TicketWithUserVote[]>([]);
  const [loading, setLoading] = useState(true);
  const [votingStates, setVotingStates] = useState<Record<string, boolean>>({});
  const [sortBy, setSortBy] = useState<SortOption>('popular');
  const [filterBy, setFilterBy] = useState<FilterOption>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [user, setUser] = useState<{ $id: string; prefs: UserPrefs } | null>(null);

  useEffect(() => {
    const fetchUserAndTickets = async () => {
      setLoading(true);
      try {
        const currentUser = await account.get();
        setUser(currentUser);
        
        const userCity = (currentUser.prefs as UserPrefs)?.city;
        
        // Fetch tickets for the user's city, or all tickets if no city is set
        const cityTickets = await getTicketsByCity(userCity || '', sortBy);
        
        if (!userCity) {
          toast({
            title: "Showing All Reports",
            description: "Update your profile with your city to see city-specific reports.",
            variant: "default"
          });
        }
        
        // Get user votes for all tickets
        const ticketsWithVotes = await Promise.all(
          cityTickets.map(async (ticket) => {
            const userVote = await getUserVote(ticket.$id, currentUser.$id);
            return { ...ticket, userVote };
          })
        );
        
        setTickets(ticketsWithVotes);
        setFilteredTickets(ticketsWithVotes);
      } catch (error) {
        console.error("Error fetching community data:", error);
        toast({
          title: "Error",
          description: "Failed to load community reports. Please try again.",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };

    fetchUserAndTickets();
  }, [sortBy]);

  // Filter and search logic
  useEffect(() => {
    let filtered = tickets;

    // Filter by status
    if (filterBy !== 'all') {
      filtered = filtered.filter(ticket => ticket.status === filterBy);
    }

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(ticket => 
        ticket.title.toLowerCase().includes(query) ||
        ticket.description.toLowerCase().includes(query) ||
        ticket.category.toLowerCase().includes(query) ||
        ticket.address?.toLowerCase().includes(query)
      );
    }

    setFilteredTickets(filtered);
  }, [tickets, filterBy, searchQuery]);

  const handleVote = async (ticketId: string, voteType: 'up' | 'down') => {
    if (!user) return;

    setVotingStates(prev => ({ ...prev, [ticketId]: true }));

    try {
      await castVote(
        ticketId, 
        user.$id, 
        voteType, 
        user.prefs.city, 
        user.prefs.pincode
      );

      // Update the local state
      const updatedTickets = await Promise.all(
        tickets.map(async (ticket) => {
          if (ticket.$id === ticketId) {
            // Refetch this ticket's data and user vote
            const userVote = await getUserVote(ticketId, user.$id);
            const updatedTicket = { ...ticket, userVote };
            
            // Update vote counts locally for immediate feedback
            if (userVote) {
              if (voteType === 'up') {
                updatedTicket.upvoteCount = (ticket.upvoteCount || 0) + (ticket.userVote ? 0 : 1);
                if (ticket.userVote?.voteType === 'down') {
                  updatedTicket.downvoteCount = Math.max(0, (ticket.downvoteCount || 0) - 1);
                }
              } else {
                updatedTicket.downvoteCount = (ticket.downvoteCount || 0) + (ticket.userVote ? 0 : 1);
                if (ticket.userVote?.voteType === 'up') {
                  updatedTicket.upvoteCount = Math.max(0, (ticket.upvoteCount || 0) - 1);
                }
              }
            } else {
              // Vote was removed
              if (ticket.userVote?.voteType === 'up') {
                updatedTicket.upvoteCount = Math.max(0, (ticket.upvoteCount || 0) - 1);
              } else if (ticket.userVote?.voteType === 'down') {
                updatedTicket.downvoteCount = Math.max(0, (ticket.downvoteCount || 0) - 1);
              }
            }
            
            updatedTicket.netVotes = (updatedTicket.upvoteCount || 0) - (updatedTicket.downvoteCount || 0);
            return updatedTicket;
          }
          return ticket;
        })
      );

      setTickets(updatedTickets);

      toast({
        title: "Vote Recorded",
        description: "Your vote has been recorded successfully.",
      });
    } catch (error) {
      console.error("Error voting:", error);
      toast({
        title: "Vote Failed",
        description: "Failed to record your vote. Please try again.",
        variant: "destructive"
      });
    } finally {
      setVotingStates(prev => ({ ...prev, [ticketId]: false }));
    }
  };

  const getBadgeVariant = (status: Ticket['status']) => {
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
      case 'open': return <AlertTriangle className="w-4 h-4" />;
      case 'inprogress': return <Clock className="w-4 h-4" />;
      case 'resolved': return <CheckCircle2 className="w-4 h-4" />;
      case 'closed': return <CheckCircle2 className="w-4 h-4" />;
      default: return <AlertTriangle className="w-4 h-4" />;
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

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading community reports...</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-6">
      {/* Header */}
      <div className="mb-6 sm:mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
              <Users className="w-6 h-6 sm:w-8 sm:h-8 text-primary" />
              Community Reports
            </h1>
            <p className="text-muted-foreground mt-1 text-sm sm:text-base">
              {user?.prefs.city ? `Reports from ${user.prefs.city} • ` : 'All community reports • '}
              Upvote issues that matter to you
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-4">
            <Badge variant="outline" className="w-fit">
              <TrendingUp className="w-3 h-3 mr-1" />
              {filteredTickets.length} Reports
            </Badge>
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <Card className="mb-6">
        <CardHeader className="pb-3">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <Filter className="w-4 h-4" />
            Filters & Search
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search reports..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Sort By</label>
              <Select value={sortBy} onValueChange={(value: SortOption) => setSortBy(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="popular">Most Popular</SelectItem>
                  <SelectItem value="recent">Most Recent</SelectItem>
                  <SelectItem value="status">By Status</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Filter Status</label>
              <Select value={filterBy} onValueChange={(value: FilterOption) => setFilterBy(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="inprogress">In Progress</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end">
              <Button 
                variant="outline" 
                onClick={() => {
                  setSearchQuery('');
                  setFilterBy('all');
                  setSortBy('popular');
                }}
                className="w-full h-10"
              >
                Clear All
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Reports Grid */}
      {filteredTickets.length === 0 ? (
        <Card className="py-12">
          <CardContent className="text-center">
            <AlertTriangle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Reports Found</h3>
            <p className="text-muted-foreground mb-4">
              {searchQuery || filterBy !== 'all' 
                ? 'No reports match your current filters.' 
                : 'No reports have been made in your city yet.'
              }
            </p>
            <Link href="/dashboard/report">
              <Button>Report an Issue</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
          {filteredTickets.map((ticket) => (
            <Card key={ticket.$id} className="group hover:shadow-lg transition-all duration-200 overflow-hidden">
              {ticket.photoUrl && (
                <div className="relative h-40 sm:h-48 overflow-hidden">
                  <Image 
                    src={ticket.photoUrl} 
                    alt={ticket.title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                  <div className="absolute inset-0 bg-black/20 group-hover:bg-black/30 transition-colors duration-200" />
                  <Badge 
                    variant={getBadgeVariant(ticket.status)}
                    className="absolute top-2 right-2 capitalize"
                  >
                    {getStatusIcon(ticket.status)}
                    <span className="ml-1">{ticket.status}</span>
                  </Badge>
                </div>
              )}
              
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-base sm:text-lg line-clamp-2 group-hover:text-primary transition-colors">
                      {ticket.title}
                    </CardTitle>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-xs capitalize">
                        {ticket.category}
                      </Badge>
                      <span className={cn("text-xs font-medium", getPriorityColor(ticket.priority))}>
                        {ticket.priority} {ticket.priorityScore ? `(${ticket.priorityScore.toFixed(1)})` : ''}
                      </span>
                    </div>
                  </div>
                  {!ticket.photoUrl && (
                    <Badge 
                      variant={getBadgeVariant(ticket.status)}
                      className="capitalize flex-shrink-0"
                    >
                      {getStatusIcon(ticket.status)}
                      <span className="ml-1 hidden sm:inline">{ticket.status}</span>
                    </Badge>
                  )}
                </div>
                
                <p className="text-sm text-muted-foreground line-clamp-2 mt-2">
                  {ticket.description}
                </p>
              </CardHeader>

              <CardContent className="pt-0">
                <div className="flex items-center gap-1 text-xs text-muted-foreground mb-3">
                  <MapPin className="w-3 h-3 flex-shrink-0" />
                  <span className="truncate">{ticket.address || ticket.location}</span>
                </div>

                <div className="flex items-center justify-between">
                  {/* Voting Buttons */}
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleVote(ticket.$id, 'up')}
                      disabled={votingStates[ticket.$id]}
                      className={cn(
                        "h-8 px-2 text-xs hover:bg-green-50 hover:text-green-600",
                        ticket.userVote?.voteType === 'up' && "bg-green-100 text-green-600"
                      )}
                    >
                      {votingStates[ticket.$id] ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <ChevronUp className="w-3 h-3" />
                      )}
                      <span className="ml-1">{ticket.upvoteCount || 0}</span>
                    </Button>
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleVote(ticket.$id, 'down')}
                      disabled={votingStates[ticket.$id]}
                      className={cn(
                        "h-8 px-2 text-xs hover:bg-red-50 hover:text-red-600",
                        ticket.userVote?.voteType === 'down' && "bg-red-100 text-red-600"
                      )}
                    >
                      {votingStates[ticket.$id] ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <ChevronDown className="w-3 h-3" />
                      )}
                      <span className="ml-1">{ticket.downvoteCount || 0}</span>
                    </Button>

                    <div className="ml-2 text-xs text-muted-foreground">
                      Net: {ticket.netVotes || 0}
                    </div>
                  </div>

                  {/* View Details Button */}
                  <Link href={`/dashboard/issues/${ticket.$id}`}>
                    <Button variant="outline" size="sm" className="h-8 px-3 text-xs">
                      <Eye className="w-3 h-3 mr-1" />
                      View
                    </Button>
                  </Link>
                </div>

                <div className="flex items-center justify-between mt-2 pt-2 border-t text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(ticket.$createdAt).toLocaleDateString()}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

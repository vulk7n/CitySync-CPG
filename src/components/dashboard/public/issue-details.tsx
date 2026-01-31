
"use client";

import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useState, useEffect } from 'react';
import { account } from "@/lib/appwrite";
import { getUserVote, castVote } from "@/lib/database";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { 
  Clock, 
  FileText, 
  MapPin, 
  Tag, 
  User, 
  MessageSquare, 
  CheckCircle,
  ChevronUp,
  ChevronDown,
  Loader2,
  TrendingUp
} from "lucide-react";
import { TicketTime } from "@/components/dashboard/public/ticket-time";
import AddUpdateForm from "@/components/dashboard/public/add-update-form";
import type { TicketWithUpdates, Upvote } from "@/lib/database";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { AdminTicketActions } from "@/components/admin/admin-ticket-actions";
import { UserRole, canAccessAdminArea, getRoleFromPrefs } from "@/lib/types/user-roles";
import { TicketStatusPoller } from "@/components/dashboard/public/ticket-status-poller";

const SingleIssueMap = dynamic(() => import('@/components/dashboard/public/single-issue-map'), {
  ssr: false,
  loading: () => <Skeleton className="w-full h-full min-h-[300px]" />,
});

function getBadgeVariant(status: TicketWithUpdates["status"]): "info" | "warning" | "success" | "destructive" {
  switch (status) {
    case "open":
      return "info";
    case "inprogress":
      return "warning";
    case "resolved":
      return "success";
    case "closed":
      return "destructive";
    default:
      return "info";
  }
}

// Voting Component
function VotingSection({ ticket }: { ticket: TicketWithUpdates }) {
  const [userVote, setUserVote] = useState<Upvote | null>(null);
  const [isVoting, setIsVoting] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [currentVotes, setCurrentVotes] = useState({
    upvotes: ticket.upvotes || 0,
    downvotes: ticket.downvotes || 0,
    netVotes: ticket.netVotes || 0
  });

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const user = await account.get();
        setUserId(user.$id);
        
        if (user.$id) {
          const vote = await getUserVote(user.$id, ticket.$id);
          setUserVote(vote);
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      }
    };

    fetchUserData();
  }, [ticket.$id]);

  const handleVote = async (voteType: 'upvote' | 'downvote') => {
    if (!userId) {
      toast({
        title: "Authentication required",
        description: "Please log in to vote on reports.",
        variant: "destructive"
      });
      return;
    }

    setIsVoting(true);
    try {
      const result = await castVote(userId, ticket.$id, voteType);
      
      if (result.success) {
        setUserVote(result.vote);
        setCurrentVotes({
          upvotes: result.ticket.upvotes || 0,
          downvotes: result.ticket.downvotes || 0,
          netVotes: result.ticket.netVotes || 0
        });
        
        toast({
          title: "Vote recorded",
          description: `Your ${voteType} has been recorded.`,
        });
      } else {
        toast({
          title: "Vote failed",
          description: result.message || "Failed to record vote.",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error voting:', error);
      toast({
        title: "Error",
        description: "Failed to record vote. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsVoting(false);
    }
  };

  return (
    <div className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
      <div className="flex items-center gap-2">
        <Button
          variant={userVote?.voteType === 'upvote' ? 'default' : 'outline'}
          size="sm"
          onClick={() => handleVote('upvote')}
          disabled={isVoting}
          className={cn(
            "flex items-center gap-1 transition-all",
            userVote?.voteType === 'upvote' && "bg-green-500 hover:bg-green-600 text-white"
          )}
        >
          {isVoting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ChevronUp className="h-4 w-4" />
          )}
          <span>{currentVotes.upvotes}</span>
        </Button>
        
        <Button
          variant={userVote?.voteType === 'downvote' ? 'default' : 'outline'}
          size="sm"
          onClick={() => handleVote('downvote')}
          disabled={isVoting}
          className={cn(
            "flex items-center gap-1 transition-all",
            userVote?.voteType === 'downvote' && "bg-red-500 hover:bg-red-600 text-white"
          )}
        >
          {isVoting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
          <span>{currentVotes.downvotes}</span>
        </Button>
      </div>
      
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <TrendingUp className="h-4 w-4" />
        <span className={cn(
          "font-medium",
          currentVotes.netVotes > 0 && "text-green-600 dark:text-green-400",
          currentVotes.netVotes < 0 && "text-red-600 dark:text-red-400"
        )}>
          {currentVotes.netVotes > 0 ? '+' : ''}{currentVotes.netVotes} net votes
        </span>
      </div>
    </div>
  );
}

export default function IssueDetails({ ticket: initialTicket }: { ticket: TicketWithUpdates }) {
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);
  const [ticket, setTicket] = useState<TicketWithUpdates>(initialTicket);

  // Fetch user role
  useEffect(() => {
    const fetchUserRole = async () => {
      try {
        const user = await account.get();
        const role = getRoleFromPrefs(user.prefs);
        setUserRole(role);
      } catch (error) {
        console.error('Error fetching user role:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserRole();
  }, []);

  // Safely parse updates
  const updates = Array.isArray(ticket.updates) ? ticket.updates.map(u => {
    try {
      // Updates might be strings or already objects, handle both
      return typeof u === 'string' ? JSON.parse(u) : u;
    } catch (e) {
      console.error("Failed to parse ticket update:", e);
      return {text: "Error parsing update", timestamp: new Date().toISOString(), updatedBy: "System"};
    }
  }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()) : [];

  const locationMatch = ticket.location.match(/~(-?\d+\.\d+), ?(-?\d+\.\d+)/);
  const lat = locationMatch ? parseFloat(locationMatch[1]) : null;
  const lon = locationMatch ? parseFloat(locationMatch[2]) : null;

  const handleTicketUpdate = (updatedTicket: TicketWithUpdates) => {
    setTicket(updatedTicket);
  };

  return (
    <div className="grid lg:grid-cols-3 gap-8 max-w-7xl mx-auto">
      {/* Real-time polling for updates */}
      <TicketStatusPoller 
        ticketId={ticket.$id}
        initialTicket={initialTicket}
        onTicketUpdate={handleTicketUpdate}
        pollInterval={30000} // Poll every 30 seconds
      />
      <div className="lg:col-span-2 space-y-8">
        {/* Voting Section */}
        <VotingSection ticket={ticket} />
        
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
              <div>
                <CardTitle className="text-2xl font-bold">{ticket.title}</CardTitle>
                <CardDescription className="mt-2">
                  Ticket ID: {ticket.$id}
                </CardDescription>
              </div>
              <Badge variant={getBadgeVariant(ticket.status)} className="text-sm self-start sm:self-center capitalize">
                {ticket.status}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-foreground leading-relaxed">
              {ticket.description}
            </p>
          </CardContent>
        </Card>

        {/* Map and Image Section */}
        {(ticket.photoUrl || (lat && lon)) && (
          <div className="space-y-6">
            {/* Show both map and image in a grid if both exist */}
            {ticket.photoUrl && lat && lon && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                {/* Location Map */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                      <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
                      Issue Location
                    </CardTitle>
                    <CardDescription className="text-xs sm:text-sm">
                      Click to view on Google Maps
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="h-[250px] sm:h-[300px] w-full rounded-b-lg overflow-hidden">
                      <SingleIssueMap lat={lat} lon={lon} title={ticket.title} />
                    </div>
                  </CardContent>
                </Card>

                {/* Issue Photo */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                      <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
                      Issue Photo
                    </CardTitle>
                    <CardDescription className="text-xs sm:text-sm">
                      Photo evidence of the reported issue
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-3 sm:p-6">
                    <div className="aspect-video relative rounded-lg overflow-hidden border bg-muted">
                      <Image 
                        src={ticket.photoUrl} 
                        alt={`Photo of ${ticket.title}`}
                        fill
                        className="object-cover hover:scale-105 transition-transform duration-300"
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        priority
                        onError={(e) => {
                          console.error('Failed to load image:', ticket.photoUrl);
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Show only map if no photo */}
            {!ticket.photoUrl && lat && lon && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-primary" />
                    Issue Location
                  </CardTitle>
                  <CardDescription>
                    Exact location where this issue was reported
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="h-[400px] sm:h-[500px] w-full rounded-b-lg overflow-hidden">
                    <SingleIssueMap lat={lat} lon={lon} title={ticket.title} />
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Show only photo if no valid coordinates */}
            {ticket.photoUrl && (!lat || !lon) && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FileText className="w-5 h-5 text-primary" />
                    Issue Photo
                  </CardTitle>
                  <CardDescription>
                    Visual evidence of the reported issue
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-3 sm:p-6">
                  <div className="aspect-video relative rounded-lg overflow-hidden border bg-muted max-w-2xl mx-auto">
                    <Image 
                      src={ticket.photoUrl} 
                      alt={`Photo of ${ticket.title}`}
                      fill
                      className="object-cover hover:scale-105 transition-transform duration-300"
                      sizes="(max-width: 768px) 100vw, 66vw"
                      priority
                      onError={(e) => {
                        console.error('Failed to load image:', ticket.photoUrl);
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5" /> Status History & Updates
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="relative border-l border-border ml-2">
              {updates.map((update, index) => (
                <li key={index} className="mb-6 ml-6">
                  <span className="absolute flex items-center justify-center w-6 h-6 bg-primary/20 rounded-full -left-3 ring-8 ring-background">
                    <MessageSquare className="w-3 h-3 text-primary" />
                  </span>
                  <h3 className="text-md font-semibold text-foreground">
                    {update.text}
                  </h3>
                  <p className="text-sm font-normal text-muted-foreground mt-1">
                    Updated by {update.updatedBy} on <TicketTime timestamp={update.timestamp} />
                  </p>
                </li>
              ))}
               <li className="mb-6 ml-6">
                 <span className="absolute flex items-center justify-center w-6 h-6 bg-muted rounded-full -left-3 ring-8 ring-background">
                    <CheckCircle className="w-3 h-3 text-muted-foreground" />
                </span>
                <h3 className="text-md font-semibold text-foreground">
                  Issue Reported
                </h3>
                <p className="text-sm font-normal text-muted-foreground mt-1">
                  By user {ticket.reportedBy.substring(0,8)}... on <TicketTime timestamp={ticket.$createdAt} />
                </p>
              </li>
            </ol>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Ticket Details
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-3">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-muted-foreground" />
              <span>
                <strong>Location:</strong>{' '}
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ticket.location.replace('~',''))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-primary"
                >
                  {ticket.address || ticket.location}
                </a>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-muted-foreground" />
              <span>
                <strong>Category:</strong> {ticket.category}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-muted-foreground" />
              <span>
                <strong>Priority:</strong> {ticket.priority} {ticket.priorityScore ? `(${ticket.priorityScore.toFixed(1)})` : ''}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-muted-foreground" />
              <span>
                <strong>Reported By:</strong> {ticket.reportedBy}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-muted-foreground" />
              <span>
                <strong>Community Support:</strong>{' '}
                <span className={cn(
                  "font-medium",
                  (ticket.netVotes || 0) > 0 && "text-green-600 dark:text-green-400",
                  (ticket.netVotes || 0) < 0 && "text-red-600 dark:text-red-400"
                )}>
                  {(ticket.netVotes || 0) > 0 ? '+' : ''}{ticket.netVotes || 0} votes
                </span>
                <span className="text-muted-foreground text-xs ml-2">
                  ({ticket.upvotes || 0} up, {ticket.downvotes || 0} down)
                </span>
              </span>
            </div>
          </CardContent>
        </Card>
        
        {/* Admin Actions */}
        {!loading && canAccessAdminArea(userRole) && (
          <AdminTicketActions
            ticket={ticket}
            currentUserRole={userRole}
            onTicketUpdated={() => window.location.reload()}
          />
        )}
        
        <AddUpdateForm ticket={ticket} />
      </div>
    </div>
  );
}

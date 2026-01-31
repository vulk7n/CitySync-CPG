"use client";

import { useEffect, useState, useCallback } from 'react';
import { getTicketById, type TicketWithUpdates } from '@/lib/database';
import { toast } from '@/hooks/use-toast';

interface TicketStatusPollerProps {
  ticketId: string;
  initialTicket: TicketWithUpdates;
  onTicketUpdate: (updatedTicket: TicketWithUpdates) => void;
  pollInterval?: number; // in milliseconds, default 30 seconds
}

export function TicketStatusPoller({ 
  ticketId, 
  initialTicket, 
  onTicketUpdate, 
  pollInterval = 30000 
}: TicketStatusPollerProps) {
  const [lastUpdateTime, setLastUpdateTime] = useState<string>(initialTicket.$updatedAt);
  const [isPolling, setIsPolling] = useState(false);

  const pollForUpdates = useCallback(async () => {
    if (isPolling) return; // Prevent multiple simultaneous polls
    
    try {
      setIsPolling(true);
      const updatedTicket = await getTicketById(ticketId);
      
      if (updatedTicket && updatedTicket.$updatedAt !== lastUpdateTime) {
        console.log('Ticket update detected:', {
          old: lastUpdateTime,
          new: updatedTicket.$updatedAt,
          status: updatedTicket.status
        });
        
        setLastUpdateTime(updatedTicket.$updatedAt);
        onTicketUpdate(updatedTicket);
        
        // Show toast notification about the update
        const hasNewUpdates = Array.isArray(updatedTicket.updates) && 
          updatedTicket.updates.length > (initialTicket.updates?.length || 0);
        
        const statusChanged = updatedTicket.status !== initialTicket.status;
        
        if (statusChanged || hasNewUpdates) {
          toast({
            title: "Ticket Updated",
            description: statusChanged 
              ? `Status changed to "${updatedTicket.status}"` 
              : "New update available",
            duration: 5000,
          });
        }
      }
    } catch (error) {
      console.error('Error polling for ticket updates:', error);
    } finally {
      setIsPolling(false);
    }
  }, [ticketId, lastUpdateTime, isPolling, onTicketUpdate, initialTicket]);

  useEffect(() => {
    // Set up polling interval
    const interval = setInterval(pollForUpdates, pollInterval);

    // Poll immediately on mount
    pollForUpdates();

    // Cleanup interval on unmount
    return () => clearInterval(interval);
  }, [pollForUpdates, pollInterval]);

  // Poll when tab becomes visible again (user returns to page)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        pollForUpdates();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [pollForUpdates]);

  // This component doesn't render anything visible
  return null;
}
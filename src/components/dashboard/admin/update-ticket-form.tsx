"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Wand2, Sparkles } from "lucide-react";
import { updateTicketStatus } from "@/ai/flows/update-ticket-status-flow";
import {
  UpdateTicketStatusOutput,
  UpdateTicketStatusInputSchema
} from "@/ai/flows/update-ticket-status-types";
import type { Ticket, TicketWithUpdates } from "@/lib/database";
import { toast } from "@/hooks/use-toast";
import { updateTicket } from "@/lib/database";


export default function UpdateTicketForm({ ticket }: { ticket: TicketWithUpdates }) {
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [status, setStatus] = useState(ticket.status);
  const [priority, setPriority] = useState(ticket.priority);
  const [updateNotes, setUpdateNotes] = useState("");

  const handleAnalysis = async () => {
    setLoading(true);
    try {
       const allUpdates = ticket.updates.map(u => {
        try {
          const parsed = typeof u === 'string' ? JSON.parse(u) : u;
          return `${parsed.text} (by ${parsed.updatedBy})`;
        } catch {
          return "Unreadable update";
        }
      }).join('\n');
      
      const input = {
        issueDescription: ticket.description,
        currentStatus: ticket.status,
        currentPriority: ticket.priority,
        updateHistory: allUpdates,
      };

      const validatedInput = UpdateTicketStatusInputSchema.parse(input);

      const output = await updateTicketStatus(validatedInput);
      
      // Pre-fill the form with AI suggestions
      setStatus(output.suggestedStatus);
      setPriority(output.suggestedPriority);
      setUpdateNotes(output.updateSummary);

    } catch (error) {
      console.error("AI analysis failed:", error);
      toast({
        title: "AI Analysis Failed",
        description: "Could not get AI suggestions. Please update manually.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!updateNotes) {
        toast({ title: "Update notes cannot be empty.", variant: "destructive" });
        return;
    }
    setIsSubmitting(true);
    try {
        await updateTicket(
            ticket.$id, 
            { status, priority },
            updateNotes,
            "Admin" // In a real app, get the current admin's name/ID
        );

        toast({
            title: "Ticket Updated",
            description: `Ticket ${ticket.$id} has been updated successfully.`,
        });
        
        // Optionally, refresh the page or re-fetch data
        window.location.reload();

    } catch(error) {
        console.error("Failed to update ticket", error);
        toast({
            title: "Update Failed",
            description: "Could not save ticket updates. Please try again.",
            variant: "destructive"
        });
    } finally {
        setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          AI Assisted Update
        </CardTitle>
        <CardDescription>
          Update the ticket status and priority. Use AI to get suggestions based on the ticket's history.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
           <Button type="button" onClick={handleAnalysis} disabled={loading} className="w-full mb-4 gap-2">
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Analyzing...
              </>
            ) : (
             <>
                <Wand2 className="w-4 h-4" />
                Suggest with AI
             </>
            )}
          </Button>

          <div className="grid grid-cols-2 gap-4">
             <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select value={status} onValueChange={(value: any) => setStatus(value)}>
                    <SelectTrigger id="status">
                        <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="open">Open</SelectItem>
                        <SelectItem value="inprogress">In Progress</SelectItem>
                        <SelectItem value="resolved">Resolved</SelectItem>
                        <SelectItem value="closed">Closed</SelectItem>
                    </SelectContent>
                </Select>
             </div>
             <div className="space-y-2">
                <Label htmlFor="priority">Priority</Label>
                 <Select value={priority} onValueChange={(value: any) => setPriority(value)}>
                    <SelectTrigger id="priority">
                        <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Low">Low</SelectItem>
                        <SelectItem value="Medium">Medium</SelectItem>
                        <SelectItem value="High">High</SelectItem>
                    </SelectContent>
                </Select>
             </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="update-notes">Update Notes</Label>
            <Textarea 
                id="update-notes" 
                placeholder="Add notes about this status change..." 
                value={updateNotes}
                onChange={(e) => setUpdateNotes(e.target.value)}
                required
            />
          </div>

          <Button type="submit" className="w-full" disabled={isSubmitting}>
             {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Save Changes"}
          </Button>

        </form>
      </CardContent>
    </Card>
  );
}

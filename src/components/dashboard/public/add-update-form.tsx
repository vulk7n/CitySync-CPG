
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { MessageSquarePlus, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { updateTicket } from "@/lib/database";
import { account } from "@/lib/appwrite";
import type { Models } from "appwrite";

export default function AddUpdateForm({ ticketId }: { ticketId: string }) {
  const [updateText, setUpdateText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!updateText.trim()) {
      toast({ title: "Comment cannot be empty.", variant: "destructive" });
      return;
    }
    setIsLoading(true);

    try {
      const user = await account.get();
      const updatedBy = user.name || `User (${user.$id.slice(0, 6)}...)`;
      
      // We are only adding an update, not changing status or priority from the public view
      await updateTicket(ticketId, {}, updateText, updatedBy);

      toast({
        title: "Update Added",
        description: "Your comment has been added to the ticket.",
      });
      setUpdateText("");
      // Refresh the page to show the new update
      window.location.reload();
    } catch (error: any) {
      console.error("Failed to add update:", error);
      toast({
        title: "Error",
        description: error.message || "Could not add your update. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Add an Update</CardTitle>
        <CardDescription>
          Provide more information or add a comment to this report.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Textarea
            placeholder="E.g., 'The pothole seems to have gotten worse after the rain yesterday.'"
            value={updateText}
            onChange={(e) => setUpdateText(e.target.value)}
            required
            rows={4}
          />
          <Button type="submit" disabled={isLoading} className="w-full">
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <MessageSquarePlus className="mr-2 h-4 w-4" />
            )}
            {isLoading ? "Submitting..." : "Add Comment"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

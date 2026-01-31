'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { account } from '@/lib/appwrite';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Trash2, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

interface DeleteUpdateButtonProps {
  ticketId: string;
  updateIndex: number;
  updateText: string;
}

export function DeleteUpdateButton({ 
  ticketId, 
  updateIndex, 
  updateText 
}: DeleteUpdateButtonProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const { toast } = useToast();
  const router = useRouter();
  
  // Get user ID on component mount
  useEffect(() => {
    const getUserId = async () => {
      try {
        const user = await account.get();
        setUserId(user.$id);
      } catch (error) {
        console.error('Failed to get user ID:', error);
      }
    };
    getUserId();
  }, []);

  const handleDelete = async () => {
    setIsDeleting(true);
    
    if (!userId) {
      toast({
        title: "Error",
        description: "User not authenticated",
        variant: "destructive",
      });
      setIsDeleting(false);
      return;
    }
    
    try {
      const response = await fetch(`/api/admin/tickets/${ticketId}/updates/${updateIndex}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': userId,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete update');
      }

      toast({
        title: "Success",
        description: "Update deleted successfully",
      });
      setIsOpen(false);
      
      // Refresh the page to show updated data
      router.refresh();
    } catch (error) {
      console.error('Error deleting update:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : 'Failed to delete update',
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  // Truncate update text for confirmation dialog
  const truncatedText = updateText.length > 100 
    ? `${updateText.substring(0, 100)}...` 
    : updateText;

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0 hover:bg-destructive/10 hover:text-destructive"
          title="Delete this update"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Update</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to delete this update? This action cannot be undone.
            <br />
            <br />
            <strong>Update:</strong> "{truncatedText}"
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={isDeleting}
            className="bg-destructive hover:bg-destructive/90"
          >
            {isDeleting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Deleting...
              </>
            ) : (
              'Delete Update'
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
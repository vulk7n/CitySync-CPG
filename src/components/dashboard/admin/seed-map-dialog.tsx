
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MapPin, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { createTicketFromAddress } from "@/app/(admin)/admin/actions";

export function SeedMapDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  const handleSeed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address) {
      toast({ title: "Address is required", variant: "destructive" });
      return;
    }
    setLoading(true);

    try {
      const result = await createTicketFromAddress(address);
      if (result.success) {
        toast({
          title: "Success!",
          description: result.message,
        });
        setIsOpen(false);
        setAddress("");
        router.refresh(); // Refresh the page to show new data if needed
      } else {
        throw new Error(result.message);
      }
    } catch (error: any) {
      toast({
        title: "Seeding Failed",
        description: error.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1">
          <MapPin className="h-3.5 w-3.5" />
          <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
            Seed Map
          </span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Seed Map with Custom Marker</DialogTitle>
          <DialogDescription>
            Enter a full address to create a new ticket marker on the map for
            prototyping.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSeed}>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="address" className="text-right">
                Address
              </Label>
              <Input
                id="address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="col-span-3"
                placeholder="e.g., 1600 Amphitheatre Parkway, Mountain View, CA"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Seeding...
                </>
              ) : (
                "Add Marker"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

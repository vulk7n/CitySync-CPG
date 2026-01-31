"use client";

import { useState } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Pencil } from "lucide-react";
import type { Responder } from "@/lib/data";
import { toast } from "@/hooks/use-toast";

export function EditResponderDialog({ responder }: { responder: Responder }) {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState(responder.position);
  const [department, setDepartment] = useState<Responder['department']>(responder.department);

  const handleSaveChanges = () => {
    // In a real app, you would call an API to update the responder's data in the database.
    console.log("Saving changes for", responder.id, { position, department });
    toast({
        title: "Responder Updated",
        description: `${responder.name}'s details have been saved.`
    })
    setIsOpen(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
            <Pencil className="w-4 h-4 mr-2" />
            Edit
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Responder: {responder.name}</DialogTitle>
          <DialogDescription>
            Update the department and position for this responder.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="department" className="text-right">
              Department
            </Label>
            <div className="col-span-3">
                <Select value={department} onValueChange={(value: Responder['department']) => setDepartment(value)}>
                    <SelectTrigger id="department">
                        <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Public Works">Public Works</SelectItem>
                        <SelectItem value="Sanitation">Sanitation</SelectItem>
                        <SelectItem value="Parks & Recreation">Parks & Recreation</SelectItem>
                        <SelectItem value="Transportation">Transportation</SelectItem>
                    </SelectContent>
                </Select>
             </div>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="position" className="text-right">
              Position
            </Label>
            <Input
              id="position"
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              className="col-span-3"
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" onClick={handleSaveChanges}>Save Changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

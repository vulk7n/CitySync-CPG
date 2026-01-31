import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Building } from "lucide-react";

export default function AdminProjectsPage() {
  return (
    <div className="flex flex-1 items-center justify-center">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
            <div className="mx-auto bg-primary/10 p-3 rounded-full w-fit">
                <Building className="w-10 h-10 text-primary" />
            </div>
        </CardHeader>
        <CardContent>
          <CardTitle className="text-2xl">Manage Projects</CardTitle>
          <CardDescription className="mt-2">
            This page is under construction. Soon you'll be able to add and update local government projects.
          </CardDescription>
        </CardContent>
      </Card>
    </div>
  );
}

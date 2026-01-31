import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Building } from "lucide-react";

export default function ProjectsPage() {
  return (
    <div className="flex flex-1 items-center justify-center">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
            <div className="mx-auto bg-primary/10 p-3 rounded-full w-fit">
                <Building className="w-10 h-10 text-primary" />
            </div>
        </CardHeader>
        <CardContent>
          <CardTitle className="text-2xl">Government Projects</CardTitle>
          <CardDescription className="mt-2">
            This page is under construction. Check back soon for updates on local government projects!
          </CardDescription>
        </CardContent>
      </Card>
    </div>
  );
}

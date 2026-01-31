import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Users } from "lucide-react";

export default function AdminCommunityPage() {
  return (
    <div className="flex flex-1 items-center justify-center">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
            <div className="mx-auto bg-primary/10 p-3 rounded-full w-fit">
                <Users className="w-10 h-10 text-primary" />
            </div>
        </CardHeader>
        <CardContent>
          <CardTitle className="text-2xl">Manage Communities</CardTitle>
          <CardDescription className="mt-2">
            This page is under construction. Soon you'll be able to create and manage Reddit-like communities for citizens.
          </CardDescription>
        </CardContent>
      </Card>
    </div>
  );
}

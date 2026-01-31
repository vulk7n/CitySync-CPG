import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Calendar } from "lucide-react";

export default function EventsPage() {
  return (
    <div className="flex flex-1 items-center justify-center">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
            <div className="mx-auto bg-primary/10 p-3 rounded-full w-fit">
                <Calendar className="w-10 h-10 text-primary" />
            </div>
        </CardHeader>
        <CardContent>
          <CardTitle className="text-2xl">Local Events</CardTitle>
          <CardDescription className="mt-2">
            This page is under construction. Come back later to find out about events happening in your area!
          </CardDescription>
        </CardContent>
      </Card>
    </div>
  );
}

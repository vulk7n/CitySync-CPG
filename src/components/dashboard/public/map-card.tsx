
"use client";

import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";
import type { Ticket } from "@/lib/database";
import { Card } from "@/components/ui/card";

// Dynamically import the Map component with SSR turned off
const Map = dynamic(() => import('@/components/dashboard/public/map'), {
  ssr: false,
  loading: () => (
    <Card className="flex-1 min-h-[500px] flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </Card>
  ),
});

interface MapCardProps {
  lat: number;
  lon: number;
  tickets: Ticket[];
}

export default function MapCard({ lat, lon, tickets }: MapCardProps) {
  // Default center (e.g., India)
  let centerLat = 20.5937;
  let centerLon = 78.9629;

  // Use the lat/lon from props if they are valid numbers
  if (typeof lat === 'number' && typeof lon === 'number' && !isNaN(lat) && !isNaN(lon)) {
      centerLat = lat;
      centerLon = lon;
  }

  return (
    <Card className="flex-1 min-h-[500px]">
        <Map lat={centerLat} lon={centerLon} tickets={tickets} />
    </Card>
  );
}

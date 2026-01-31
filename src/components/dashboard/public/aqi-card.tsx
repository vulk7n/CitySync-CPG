
"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Smile, Frown, Meh, SmilePlus, Angry, Skull } from "lucide-react";
import { cn } from "@/lib/utils";

type AqiData = {
  value: number;
  components: {
    co: number;
    no: number;
    no2: number;
    o3: number;
    so2: number;
    pm2_5: number;
    pm10: number;
    nh3: number;
  };
};

// Calculate US AQI from PM2.5 concentration using EPA breakpoints
function calculateUSAQI(pm25: number): number {
  const breakpoints = [
    { cLow: 0, cHigh: 12.0, iLow: 0, iHigh: 50 },
    { cLow: 12.1, cHigh: 35.4, iLow: 51, iHigh: 100 },
    { cLow: 35.5, cHigh: 55.4, iLow: 101, iHigh: 150 },
    { cLow: 55.5, cHigh: 150.4, iLow: 151, iHigh: 200 },
    { cLow: 150.5, cHigh: 250.4, iLow: 201, iHigh: 300 },
    { cLow: 250.5, cHigh: 350.4, iLow: 301, iHigh: 400 },
    { cLow: 350.5, cHigh: 500.4, iLow: 401, iHigh: 500 },
  ];

  for (const bp of breakpoints) {
    if (pm25 >= bp.cLow && pm25 <= bp.cHigh) {
      return Math.round(((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (pm25 - bp.cLow) + bp.iLow);
    }
  }
  return pm25 > 500.4 ? 500 : 0;
}

// Get AQI level info based on US AQI value
function getAqiLevel(aqi: number) {
  if (aqi <= 50) return { label: "Good", color: "text-green-500", bgColor: "from-green-500/20 to-green-500/10", icon: <Smile className="w-6 h-6" /> };
  if (aqi <= 100) return { label: "Moderate", color: "text-yellow-500", bgColor: "from-yellow-500/20 to-yellow-500/10", icon: <SmilePlus className="w-6 h-6" /> };
  if (aqi <= 150) return { label: "Unhealthy (Sensitive)", color: "text-orange-500", bgColor: "from-orange-500/20 to-orange-500/10", icon: <Meh className="w-6 h-6" /> };
  if (aqi <= 200) return { label: "Unhealthy", color: "text-red-500", bgColor: "from-red-500/20 to-red-500/10", icon: <Frown className="w-6 h-6" /> };
  if (aqi <= 300) return { label: "Very Unhealthy", color: "text-purple-500", bgColor: "from-purple-500/20 to-purple-500/10", icon: <Angry className="w-6 h-6" /> };
  return { label: "Hazardous", color: "text-rose-600", bgColor: "from-rose-600/20 to-rose-600/10", icon: <Skull className="w-6 h-6" /> };
}

export default function AqiCard({ data }: { data: AqiData }) {
  const usAqi = calculateUSAQI(data.components.pm2_5);
  const aqiInfo = getAqiLevel(usAqi);

  return (
    <Card className="group relative overflow-hidden bg-black border-white/10 hover:border-primary/30 transition-all duration-300">
      {/* Subtle gradient overlay on hover */}
      <div className="absolute inset-0 bg-gradient-to-br from-orange-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>

      <CardHeader className="relative pb-2">
        <CardTitle className="text-base font-semibold text-muted-foreground/80">Air Quality Index</CardTitle>
      </CardHeader>
      <CardContent className="relative pt-0">
        <div className="flex items-center gap-4">
          <div className={cn("p-2 rounded-xl bg-gradient-to-br flex-shrink-0", aqiInfo.bgColor, aqiInfo.color)}>
            {aqiInfo.icon}
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className={cn("text-3xl font-bold", aqiInfo.color)}>{usAqi}</span>
              <span className={cn("text-sm font-medium", aqiInfo.color)}>{aqiInfo.label}</span>
            </div>
            <p className="text-xs text-muted-foreground/70">
              PM2.5: {data.components.pm2_5.toFixed(1)} µg/m³
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}


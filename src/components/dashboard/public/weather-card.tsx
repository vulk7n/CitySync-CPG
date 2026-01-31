import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Thermometer, Cloudy, Zap, Sun, Cloud, CloudRain, CloudSnow, Wind } from "lucide-react";
import Image from 'next/image';

const iconMap: { [key: string]: React.ReactNode } = {
  "01d": <Sun className="w-6 h-6 text-yellow-400" />,
  "01n": <Sun className="w-6 h-6 text-yellow-400" />,
  "02d": <Cloudy className="w-6 h-6 text-gray-400" />,
  "02n": <Cloudy className="w-6 h-6 text-gray-400" />,
  "03d": <Cloud className="w-6 h-6 text-gray-500" />,
  "03n": <Cloud className="w-6 h-6 text-gray-500" />,
  "04d": <Cloud className="w-6 h-6 text-gray-600" />,
  "04n": <Cloud className="w-6 h-6 text-gray-600" />,
  "09d": <CloudRain className="w-6 h-6 text-blue-400" />,
  "09n": <CloudRain className="w-6 h-6 text-blue-400" />,
  "10d": <CloudRain className="w-6 h-6 text-blue-500" />,
  "10n": <CloudRain className="w-6 h-6 text-blue-500" />,
  "11d": <Zap className="w-6 h-6 text-yellow-500" />,
  "11n": <Zap className="w-6 h-6 text-yellow-500" />,
  "13d": <CloudSnow className="w-6 h-6 text-blue-200" />,
  "13n": <CloudSnow className="w-6 h-6 text-blue-200" />,
  "50d": <Wind className="w-6 h-6 text-gray-400" />,
  "50n": <Wind className="w-6 h-6 text-gray-400" />,
};


export default function WeatherCard({ data }: { data: any }) {
  if (!data) return null;

  return (
    <Card className="group relative overflow-hidden bg-black border-white/10 hover:border-primary/30 transition-all duration-300">
      {/* Subtle gradient overlay on hover */}
      <div className="absolute inset-0 bg-gradient-to-br from-orange-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>

      <CardHeader className="relative pb-2">
        <CardTitle className="text-base font-semibold text-muted-foreground/80">Current Weather in {data.city}</CardTitle>
      </CardHeader>
      <CardContent className="relative flex items-center justify-between pt-0">
        <div className="flex items-center gap-4">
          <div className="p-2 rounded-xl bg-gradient-to-br from-primary/20 to-orange-500/10">
            <Thermometer className="w-6 h-6 text-primary" />
          </div>
          <div>
            <p className="text-4xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">{Math.round(data.temperature)}°C</p>
            <p className="text-sm text-muted-foreground/70">
              Feels like {Math.round(data.feels_like)}°C
            </p>
          </div>
        </div>
        <div className="flex flex-col items-center text-center">
          <Image
            src={`http://openweathermap.org/img/wn/${data.icon}@2x.png`}
            alt={data.description}
            width={64}
            height={64}
            className="drop-shadow-lg"
          />
          <p className="text-sm capitalize text-muted-foreground/70 -mt-2">{data.description}</p>
        </div>
      </CardContent>
    </Card>
  );
}

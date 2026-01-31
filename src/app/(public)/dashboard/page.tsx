
"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import OnboardingDialog from "@/components/onboarding/onboarding-dialog";
import { getTicketsByCurrentUser, getAllTickets, Ticket } from "@/lib/database";
import { Loader2, Info, MessageSquarePlus, FileText } from "lucide-react";
import { account } from "@/lib/appwrite";
import { Models } from "appwrite";
import WeatherCard from "@/components/dashboard/public/weather-card";
import AqiCard from "@/components/dashboard/public/aqi-card";
import { Skeleton } from "@/components/ui/skeleton";

// Dynamically import the MapCard component with SSR turned off
const MapCard = dynamic(() => import('@/components/dashboard/public/map-card'), {
  ssr: false,
  loading: () => (
    <Card className="flex-1 min-h-[500px] flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </Card>
  ),
});


function getBadgeVariant(status: Ticket['status']): "info" | "warning" | "success" | "destructive" {
  switch (status) {
    case 'open':
      return 'info';
    case 'inprogress':
      return 'warning';
    case 'resolved':
      return 'success';
    case 'closed':
      return 'destructive';
    default:
      return 'info';
  }
}

export default function PublicDashboardPage() {
  const [userTickets, setUserTickets] = useState<Ticket[]>([]);
  const [allTickets, setAllTickets] = useState<Ticket[]>([]);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [locationData, setLocationData] = useState<any | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUserAndTickets = async () => {
      try {
        const user = await account.get();
        const prefs = (user.prefs as { onboardingComplete?: boolean, pincode?: string, onboardingStep?: number });

        if (!prefs.onboardingComplete) {
          setShowOnboarding(true);
          setOnboardingStep(prefs.onboardingStep || 1);
        }

        if (user && user.$id) {
          const [currentUserTickets, allPublicTickets] = await Promise.all([
            getTicketsByCurrentUser(user.$id),
            getAllTickets()
          ]);
          setUserTickets(currentUserTickets);
          setAllTickets(allPublicTickets);
        } else {
          setError("Could not retrieve user session.");
        }

        if (prefs.pincode) {
          try {
            const response = await fetch(`/api/location-data/${prefs.pincode}`);
            const data = await response.json();
            if (response.ok) {
              setLocationData(data);
            } else {
              throw new Error(data.error || 'Failed to fetch location data');
            }
          } catch (e: any) {
            console.error("Failed to fetch location data", e);
            setLocationError(e.message || "Could not load weather and AQI data.");
          }
        } else {
          setLocationError("No pincode set for this user. Please update your profile.");
        }

      } catch (err) {
        console.error(err);
        // Don't set a top-level error if it's just about onboarding state
        if (!(err instanceof Error && err.message.includes('Session not found'))) {
          setError("Failed to fetch your reported issues.");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchUserAndTickets();
  }, []);

  const handleOnboardingFinish = async () => {
    try {
      const currentPrefs = await account.getPrefs();
      await account.updatePrefs({ ...currentPrefs, onboardingComplete: true, onboardingStep: undefined });
      setShowOnboarding(false);
      // Refresh page to get latest data
      window.location.reload();
    } catch (error) {
      console.error("Failed to update onboarding status", error);
    }
  }


  if (loading) {
    return (
      <div className="flex justify-center items-center h-48">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-12 text-destructive">
        <h2 className="text-xl font-semibold">Error</h2>
        <p className="text-muted-foreground mt-2">{error}</p>
      </div>
    )
  }

  const renderLocationCards = () => {
    if (locationError) {
      return (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Weather</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Info className="w-4 h-4" />
                <p>Weather data unavailable.</p>
              </div>
              {locationError && (
                <p className="text-xs text-amber-500 mt-2">Hint: {locationError}</p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Air Quality</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Info className="w-4 h-4" />
                <p>AQI data unavailable.</p>
              </div>
            </CardContent>
          </Card>
        </>
      )
    }

    if (locationData) {
      return (
        <>
          <WeatherCard data={locationData.weather} />
          <AqiCard data={locationData.aqi} />
        </>
      )
    }

    // Still loading location data
    return (
      <>
        <Card>
          <CardHeader><CardTitle>Weather</CardTitle></CardHeader>
          <CardContent><Loader2 className="w-5 h-5 animate-spin" /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Air Quality</CardTitle></CardHeader>
          <CardContent><Loader2 className="w-5 h-5 animate-spin" /></CardContent>
        </Card>
      </>
    )
  }

  return (
    <div className="w-full max-w-7xl mx-auto">
      <OnboardingDialog
        isOpen={showOnboarding}
        startStep={onboardingStep}
        onFinish={handleOnboardingFinish}
      />

      {/* Dashboard Content */}
      <div className="space-y-6">

        {/* Top Cards - Weather & AQI with Glassmorphism */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
          {renderLocationCards()}
        </div>

        {/* Main Content Area - Mobile Stacked, Desktop Side-by-Side */}
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-4 sm:gap-6">

          {/* Map Section - Takes full width on mobile, 3/4 on desktop */}
          <div className="xl:col-span-3 order-2 xl:order-1">
            <div className="h-[300px] sm:h-[400px] md:h-[500px] xl:h-[600px]">
              {locationData?.coords && typeof locationData.coords.lat === 'number' && typeof locationData.coords.lon === 'number' ? (
                <MapCard lat={locationData.coords.lat} lon={locationData.coords.lon} tickets={allTickets} />
              ) : (
                <Skeleton className="w-full h-full rounded-lg" />
              )}
            </div>
          </div>

          {/* My Reports Sidebar - Full width on mobile, 1/4 on desktop */}
          <div className="xl:col-span-1 order-1 xl:order-2">
            <Card className="flex flex-col h-full bg-gradient-to-br from-white/5 to-white/[0.02] border-white/10 backdrop-blur-sm">
              <CardHeader className="pb-4">
                <CardTitle className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <span className="text-lg font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">My Reports</span>
                  <Button asChild size="sm" className="w-full sm:w-auto bg-gradient-to-r from-primary to-orange-500 hover:from-primary/90 hover:to-orange-500/90 shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all">
                    <Link href="/dashboard/report" className="flex items-center justify-center gap-2">
                      <MessageSquarePlus className="h-4 w-4" />
                      <span>New Report</span>
                    </Link>
                  </Button>
                </CardTitle>
                <CardDescription className="text-sm text-muted-foreground/80">
                  Issues you've reported to the city
                </CardDescription>
              </CardHeader>

              <CardContent className="flex-1 overflow-hidden px-4">
                {userTickets.length > 0 ? (
                  <ScrollArea className="h-[300px] sm:h-[350px] xl:h-[500px] pr-3">
                    <div className="space-y-3">
                      {userTickets.map((ticket) => (
                        <Card key={ticket.$id} className="group bg-gradient-to-br from-white/5 to-transparent border-white/10 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10 transition-all duration-300">
                          <CardHeader className="pb-2 px-4 pt-4">
                            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2">
                              <CardTitle className="text-sm font-semibold line-clamp-2 group-hover:text-primary transition-colors">{ticket.title}</CardTitle>
                              <Badge
                                variant={getBadgeVariant(ticket.status)}
                                className="capitalize text-xs w-fit flex-shrink-0"
                              >
                                {ticket.status}
                              </Badge>
                            </div>
                            <CardDescription className="text-xs line-clamp-2">
                              <span className="capitalize font-medium text-muted-foreground/90">{ticket.category}</span>
                              <span className="text-muted-foreground/50"> • </span>
                              <a
                                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ticket.location.replace('~', ''))}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="underline hover:text-primary transition-colors"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {ticket.address || ticket.location}
                              </a>
                            </CardDescription>
                          </CardHeader>
                          <CardFooter className="flex items-center justify-between gap-2 px-4 pb-4">
                            <p className="text-xs text-muted-foreground/70">
                              {new Date(ticket.$createdAt).toLocaleDateString()}
                            </p>
                            <Button asChild variant="ghost" size="sm" className="text-xs h-7 px-3 hover:bg-primary/10 hover:text-primary">
                              <Link href={`/dashboard/issues/${ticket.$id}`}>View Details</Link>
                            </Button>
                          </CardFooter>
                        </Card>
                      ))}
                    </div>
                  </ScrollArea>
                ) : (
                  <div className="h-[300px] sm:h-[350px] xl:h-[500px] flex flex-col items-center justify-center text-center p-6 rounded-xl bg-gradient-to-br from-white/5 to-transparent border border-dashed border-white/20">
                    <div className="p-4 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 mb-4">
                      <FileText className="w-8 h-8 text-primary" />
                    </div>
                    <h3 className="font-bold text-lg mb-2">No Reports Yet</h3>
                    <p className="text-muted-foreground/80 text-sm leading-relaxed max-w-[200px]">
                      Ready to make a difference? Report your first issue.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}


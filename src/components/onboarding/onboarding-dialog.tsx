

"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Search, CheckCircle, Upload, User, MapPin, X, Bot } from "lucide-react";
import { account, storage, ID } from "@/lib/appwrite";
import Image from "next/image";
import { AppwriteException } from "appwrite";
import { useToast } from "@/hooks/use-toast";

type OnboardingDialogProps = {
  isOpen: boolean;
  startStep: number;
  onFinish: () => void;
};

// Mock function to simulate checking username availability
const checkUsernameAvailability = async (username: string): Promise<boolean> => {
  // In a real app, you would query your user database
  await new Promise(resolve => setTimeout(resolve, 500));
  return !['admin', 'root', 'testuser', 'moderator'].includes(username.toLowerCase());
};

const CommunityCard = ({ name, members }: { name: string, members: string }) => (
    <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
        <div>
            <p className="font-semibold">{name}</p>
            <p className="text-sm text-muted-foreground">{members} members</p>
        </div>
        <Button variant="outline" size="sm">Join</Button>
    </div>
)

export default function OnboardingDialog({ isOpen, startStep, onFinish }: OnboardingDialogProps) {
  const [step, setStep] = useState(startStep);
  const { toast } = useToast();

  // Step 1: Profile
  const [username, setUsername] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [isAvailable, setIsAvailable] = useState<boolean | null>(null);
  const [pfpFile, setPfpFile] = useState<File | null>(null);
  const [pfpPreview, setPfpPreview] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Step 2: Location
  const [isVerifying, setIsVerifying] = useState(false);
  const [locationVerified, setLocationVerified] = useState<boolean | null>(null);
  const [locationDetails, setLocationDetails] = useState<{ city: string; state: string } | null>(null);
  const [verificationStatus, setVerificationStatus] = useState("Verifying your registered pincode...");

  // Update internal step state if the startStep prop changes (e.g., on first load)
  useEffect(() => {
    setStep(startStep);
  }, [startStep]);

  const updateOnboardingStep = async (newStep: number) => {
    try {
        const currentPrefs = await account.getPrefs();
        await account.updatePrefs({ ...currentPrefs, onboardingStep: newStep });
        setStep(newStep);
    } catch (error) {
        console.error("Failed to update onboarding step preference", error);
        toast({ title: "Could not save progress", variant: "destructive" });
    }
  };

  const handlePfpChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          const file = e.target.files[0];
          setPfpFile(file);
          setPfpPreview(URL.createObjectURL(file));
      }
  };

  useEffect(() => {
    if (username.length > 3) {
      setIsChecking(true);
      setIsAvailable(null);
      const timer = setTimeout(() => {
        checkUsernameAvailability(username).then(available => {
          setIsAvailable(available);
          setIsChecking(false);
        });
      }, 500); // Debounce
      return () => clearTimeout(timer);
    } else {
      setIsAvailable(null);
    }
  }, [username]);

  const handleSaveProfile = async () => {
    if (!isAvailable) {
        toast({ title: "Username not available", variant: "destructive"});
        return;
    }
    setIsSavingProfile(true);
    try {
        const currentUser = await account.get();
        if (currentUser.name !== username) {
            await account.updateName(username);
        }
        
        if (pfpFile) {
            const file = await storage.createFile('user-avatars', ID.unique(), pfpFile);
            await account.updatePrefs({ ...await account.getPrefs(), avatarId: file.$id });
        }
        
        toast({ title: "Profile Saved!", description: "Your public profile is set."});
        await updateOnboardingStep(2);

    } catch(e) {
        const error = e as AppwriteException;
        toast({ title: "Error Saving Profile", description: error.message, variant: "destructive" });
    } finally {
        setIsSavingProfile(false);
    }
  }


    const fetchLocationFromPincode = async (): Promise<{ city: string; state: string } | null> => {
        try {
            const prefs = await account.getPrefs();
            const pincode = prefs.pincode as string | undefined;

            if (!pincode) {
                throw new Error("Pincode not found in your profile.");
            }

            const response = await fetch(`/api/pincode/${pincode}`);
            if (!response.ok) throw new Error("Could not fetch location from pincode.");
            
            const data = await response.json();
            if (data && data[0]?.Status === 'Success') {
                const postOffice = data[0].PostOffice[0];
                return { city: postOffice.District, state: postOffice.State };
            }
            return null;
        } catch (error: any) {
            console.error("Failed to fetch location from pincode", error);
            toast({
                title: "Pincode Error",
                description: error.message || "Could not retrieve location for your pincode.",
                variant: "destructive",
            });
            return null;
        }
    };


  const handleLocationVerification = async () => {
    setIsVerifying(true);
    setLocationVerified(null);
    setLocationDetails(null);
    
    try {
        setVerificationStatus("Fetching city from your pincode...");
        const registeredLocation = await fetchLocationFromPincode();
        if (!registeredLocation) {
            throw new Error("Could not verify your pincode. Please try again or update it in your profile.");
        }
        const registeredCity = registeredLocation.city;
        setLocationDetails(registeredLocation);

        setVerificationStatus("Getting your device's location...");
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 });
        });

        setVerificationStatus("Checking if locations match...");
        // Use OpenStreetMap's free Nominatim API for reverse geocoding
        const geoResponse = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${position.coords.latitude}&lon=${position.coords.longitude}`);
        if (!geoResponse.ok) {
            throw new Error("Reverse geocoding service failed.");
        }
        const geoData = await geoResponse.json();
        
        // Extract city from the address object (can be in city, town, or village)
        const detectedCity = geoData.address?.city || geoData.address?.town || geoData.address?.village;
        
        const isMatch = (cityA: string, cityB: string) => {
            if (!cityA || !cityB) return false;
            const a = cityA.toLowerCase().trim();
            const b = cityB.toLowerCase().trim();
            if (a === b) return true;
            // Handle Bangalore/Bengaluru case
            if ((a === 'bangalore' && b === 'bengaluru') || (a === 'bengaluru' && b === 'bangalore')) {
                return true;
            }
            return false;
        };
        
        if (detectedCity && isMatch(detectedCity, registeredCity)) {
            setLocationVerified(true);
            toast({ title: "Location Verified!", description: "You're all set to interact with your local community." });
            await updateOnboardingStep(3);
        } else {
            throw new Error(`Location mismatch. Your registered city is ${registeredCity}, but you appear to be in ${detectedCity || 'an unknown city'}.`);
        }

    } catch (error: any) {
        setLocationVerified(false);
        const errorMessage = error.message || "An unknown error occurred during verification.";
        setVerificationStatus(errorMessage);
        toast({ title: "Location Verification Failed", description: errorMessage, variant: "destructive" });
    } finally {
        setIsVerifying(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onFinish()}>
      <DialogContent className="sm:max-w-md" onInteractOutside={(e) => e.preventDefault()}>
        {step === 1 && (
          <>
            <DialogHeader>
              <DialogTitle>Welcome to CitySync!</DialogTitle>
              <DialogDescription>
                Let's set up your public profile. This name will be visible when you post in communities.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
                <div className="flex items-center gap-4">
                    <div className="relative">
                        <label htmlFor="pfp-upload" className="cursor-pointer">
                             <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center border-2 border-dashed overflow-hidden">
                                {pfpPreview ? (
                                    <Image src={pfpPreview} alt="PFP Preview" width={80} height={80} className="object-cover w-full h-full" />
                                ) : (
                                    <Upload className="w-8 h-8 text-muted-foreground" />
                                )}
                            </div>
                        </label>
                        <Input id="pfp-upload" type="file" className="hidden" accept="image/*" onChange={handlePfpChange} />
                    </div>
                    <div className="relative flex-1">
                        <Input
                        id="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="e.g., street_savior99"
                        className="pr-10"
                        />
                        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                        {isChecking ? (
                            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                        ) : isAvailable === true ? (
                            <CheckCircle className="h-5 w-5 text-green-500" />
                        ) : isAvailable === false && username.length > 0 ? (
                            <X className="h-5 w-5 text-destructive" />
                        ) : (
                            <Search className="h-5 w-5 text-muted-foreground" />
                        )}
                        </div>
                    </div>
                </div>
                {isAvailable === false && username.length > 0 && <p className="text-sm text-destructive -mt-2">Username not available.</p>}
                {isAvailable === true && <p className="text-sm text-green-500 -mt-2">Username is available!</p>}
            </div>
            <DialogFooter>
              <Button onClick={handleSaveProfile} disabled={!isAvailable || username.length <= 3 || isSavingProfile}>
                {isSavingProfile ? <Loader2 className="w-4 h-4 animate-spin"/> : "Save and Continue"}
                </Button>
            </DialogFooter>
          </>
        )}
        {step === 2 && (
          <>
            <DialogHeader>
              <DialogTitle>Verify Your Location</DialogTitle>
              <DialogDescription>
                To connect you with local issues and communities, we'll confirm your device location matches your registered city.
              </DialogDescription>
            </DialogHeader>
            <div className="py-8 text-center flex flex-col items-center justify-center min-h-[120px]">
                {locationVerified === null && !isVerifying && (
                    <Button onClick={handleLocationVerification}>
                        <MapPin className="mr-2 h-4 w-4" />
                        Verify My Location
                    </Button>
                )}
                {isVerifying && (
                    <div className="flex flex-col items-center gap-2">
                        <Loader2 className="w-8 h-8 animate-spin" />
                        <p className="text-sm text-muted-foreground mt-4">{verificationStatus}</p>
                    </div>
                )}
                {locationVerified === true && (
                    <div className="flex flex-col items-center gap-2 text-green-500">
                        <CheckCircle className="w-12 h-12" />
                        <p className="font-semibold mt-2">Location Verified!</p>
                        {locationDetails && (
                            <p className="text-sm text-muted-foreground -mt-1">{locationDetails.city}, {locationDetails.state}</p>
                        )}
                    </div>
                )}
                {locationVerified === false && (
                     <div className="flex flex-col items-center gap-2 text-destructive">
                        <X className="w-12 h-12" />
                        <p className="font-semibold mt-2">Could Not Verify Location</p>
                        <p className="text-xs text-muted-foreground max-w-xs">{verificationStatus}</p>
                    </div>
                )}
            </div>
            <DialogFooter>
                <Button variant="ghost" onClick={() => updateOnboardingStep(1)}>Back</Button>
                 <Button onClick={() => updateOnboardingStep(3)} disabled={locationVerified !== true}>Next</Button>
            </DialogFooter>
          </>
        )}
        {step === 3 && (
            <>
                <DialogHeader>
                    <DialogTitle>Join Local Communities</DialogTitle>
                    <DialogDescription>
                        Here are some communities in your area. Join ones that interest you.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-3 py-4 max-h-60 overflow-y-auto">
                    <CommunityCard name="Mumbai Civic Action Group" members="15.2k" />
                    <CommunityCard name="Swachh Bharat Volunteers" members="25.8k" />
                    <CommunityCard name="Delhi Road Safety Initiative" members="7.1k" />
                    <CommunityCard name="Bangalore Environmentalists" members="9.5k" />
                    <CommunityCard name="NGO Connect: India" members="30.1k" />
                </div>
                <DialogFooter>
                    <Button variant="ghost" onClick={() => updateOnboardingStep(2)}>Back</Button>
                    <Button onClick={() => updateOnboardingStep(4)}>Next</Button>
                </DialogFooter>
            </>
        )}
        {step === 4 && (
            <>
                <DialogHeader>
                    <DialogTitle>Report Issues with AI</DialogTitle>
                    <DialogDescription>
                       Our AI assistant makes it easy. Just start a conversation or upload a photo.
                    </DialogDescription>
                </DialogHeader>
                 <div className="py-4">
                    <div className="bg-muted rounded-lg p-4 space-y-3">
                       <div className="flex items-start gap-2 justify-end">
                            <p className="bg-primary text-primary-foreground p-2 rounded-lg text-sm animate-fade-in-up" style={{animationDelay: '0.5s'}}>There's a big pothole on 1st street</p>
                            <div className="w-8 h-8 rounded-full bg-background flex items-center justify-center shrink-0"><User className="w-5 h-5"/></div>
                       </div>
                        <div className="flex items-start gap-2">
                             <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center shrink-0"><Bot className="w-5 h-5"/></div>
                             <p className="bg-background p-2 rounded-lg text-sm animate-fade-in-up" style={{animationDelay: '2.0s'}}>I can create a ticket for that. Is the location "1st street" correct?</p>
                       </div>
                       <div className="flex items-start gap-2 justify-end">
                            <p className="bg-primary text-primary-foreground p-2 rounded-lg text-sm animate-fade-in-up" style={{animationDelay: '3.5s'}}>Yes</p>
                            <div className="w-8 h-8 rounded-full bg-background flex items-center justify-center shrink-0"><User className="w-5 h-5"/></div>
                       </div>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="ghost" onClick={() => updateOnboardingStep(3)}>Back</Button>
                    <Button onClick={onFinish}>Get Started</Button>
                </DialogFooter>
            </>
        )}
      </DialogContent>
    </Dialog>
  );
}


"use client"

import { useState, useRef, ChangeEvent, useEffect } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { account, storage, ID, Permission, Role } from "@/lib/appwrite";
import type { Models } from "appwrite";
import dynamic from "next/dynamic";

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { toast } from "@/hooks/use-toast"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Upload, Loader2, MapPin, CheckCircle, FileText, Camera, RefreshCw, Edit, Map, ImageIcon, Video } from "lucide-react"
import { Label } from "@/components/ui/label"
import { processIssueSubmission, geocodeAddress, reverseGeocode } from "./actions";
import type { AnalyzeIssueOutput } from "@/ai/schemas/issue-analysis-schemas";
import { AppwriteException } from "appwrite";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger, DialogClose } from "@/components/ui/dialog";

const LocationPickerMap = dynamic(() => import('@/components/dashboard/public/location-picker-map'), {
  ssr: false,
  loading: () => <div className="h-[400px] w-full bg-muted flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin" /></div>,
});


type UserPrefs = Models.Preferences & {
    pincode?: string;
    city?: string;
};

const TICKET_PHOTOS_BUCKET_ID = 'ticket-photos';

export default function ReportIssuePage() {
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [location, setLocation] = useState<string | null>(null)
  const [analysisResult, setAnalysisResult] = useState<AnalyzeIssueOutput | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [user, setUser] = useState<Models.User<UserPrefs> | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingLocation, setIsFetchingLocation] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLocationDialogOpen, setIsLocationDialogOpen] = useState(false);
  const [isMapDialogOpen, setIsMapDialogOpen] = useState(false);
  const [isCameraDialogOpen, setIsCameraDialogOpen] = useState(false);
  const [manualAddress, setManualAddress] = useState("");
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [selectedMapLocation, setSelectedMapLocation] = useState<{lat: number, lng: number} | null>(null);

  const [hasCameraPermission, setHasCameraPermission] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const photoRef = useRef<HTMLCanvasElement>(null);


  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const fetchLocation = async () => {
      setIsFetchingLocation(true);
      setError(null);
      return new Promise<string | null>((resolve) => {
          navigator.geolocation.getCurrentPosition(
              (position) => {
                  const { latitude, longitude } = position.coords;
                  const newLocation = `~${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
                  setLocation(newLocation);
                  setIsFetchingLocation(false);
                  resolve(newLocation);
              },
              (err) => {
                  setError("Could not get location. Please check browser permissions.");
                  toast({ title: "Location Error", description: err.message, variant: "destructive" });
                  setIsFetchingLocation(false);
                  resolve(null);
              }
          );
      });
  };

  const runAnalysis = async (photoDataUri: string, currentLocation: string | null = null) => {
      setError(null);
      setIsLoading(true);
      try {
        const response = await fetch('/api/analyze-issue', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ photoDataUri, description: '', location: currentLocation }),
        });

        const responseText = await response.text();
        if (!response.ok) {
          try {
            const errorData = JSON.parse(responseText);
            throw new Error(errorData.error || 'Analysis failed');
          } catch (parseError) {
            throw new Error(responseText || 'Analysis failed with a non-JSON response.');
          }
        }

        const result: AnalyzeIssueOutput = JSON.parse(responseText);
        setAnalysisResult(prev => ({ ...(prev || {}), ...result }));
      } catch (err: any) {
        console.error(err);
        const errorMessage = err.message || "AI analysis failed. Please describe the issue manually.";
        setError(errorMessage);
        toast({
          title: "Analysis Failed",
          description: errorMessage,
          variant: "destructive",
        })
      } finally {
          setIsLoading(false);
      }
  }

  useEffect(() => {
    const getUser = async () => {
        try {
            const currentUser = await account.get<UserPrefs>();
            setUser(currentUser);
        } catch (e) {
            console.error("User not logged in", e);
            toast({
                title: "Authentication Error",
                description: "You must be logged in to report an issue.",
                variant: "destructive"
            });
            router.push('/login');
        }
    };
    getUser();
  }, [router]);

  useEffect(() => {
    if (isCameraDialogOpen) {
      const getCameraPermission = async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({video: true});
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
          setHasCameraPermission(true);
        } catch (error) {
          console.error('Error accessing camera:', error);
          setHasCameraPermission(false);
          toast({
            variant: 'destructive',
            title: 'Camera Access Denied',
            description: 'Please enable camera permissions in your browser settings.',
          });
          setIsCameraDialogOpen(false);
        }
      };
      getCameraPermission();
    } else {
      // Stop camera stream when dialog closes
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
        videoRef.current.srcObject = null;
      }
    }
  }, [isCameraDialogOpen]);
  
  const resetState = () => {
    setPhotoPreview(null)
    setPhotoFile(null)
    setAnalysisResult(null)
    setError(null)
    if (fileInputRef.current) {
        fileInputRef.current.value = ""
    }
  }
  
  const handlePhotoData = async (dataUri: string, file: File) => {
    resetState();
    setPhotoFile(file);
    setPhotoPreview(dataUri);
    
    // Fetch location first
    const fetchedLocation = await fetchLocation();
    
    // Then, run a single analysis with both photo and location
    await runAnalysis(dataUri, fetchedLocation);
  }

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = async (e) => {
        const dataUri = e.target?.result as string;
        await handlePhotoData(dataUri, file);
      }
      reader.readAsDataURL(file)
    }
  }

  const handleTakePicture = () => {
    if (!videoRef.current || !photoRef.current) return;

    const video = videoRef.current;
    const photo = photoRef.current;
    
    const width = video.videoWidth;
    const height = video.videoHeight;
    photo.width = width;
    photo.height = height;

    const context = photo.getContext('2d');
    if(context) {
        context.drawImage(video, 0, 0, width, height);
        const dataUri = photo.toDataURL('image/jpeg');
        
        photo.toBlob((blob) => {
            if (blob) {
                const capturedFile = new File([blob], "capture.jpg", { type: "image/jpeg" });
                handlePhotoData(dataUri, capturedFile);
            }
        }, 'image/jpeg');
    }
    setIsCameraDialogOpen(false);
  };
  
  const handleRefetchAddress = async () => {
      if (!photoPreview) {
          toast({ title: "Upload an image first", description: "Please upload an image before refetching the address."});
          return;
      }
      setIsLocationDialogOpen(false);
      const newLocation = await fetchLocation();
      if (newLocation) {
          await runAnalysis(photoPreview, newLocation);
      }
  }

  const handleUseManualAddress = async () => {
      if (!manualAddress.trim()) {
        toast({ title: "Address cannot be empty", variant: "destructive" });
        return;
      }
      setIsGeocoding(true);
      try {
        const result = await geocodeAddress(manualAddress);
        if (result && photoPreview) {
            const newLocation = `~${parseFloat(result.lat).toFixed(5)}, ${parseFloat(result.lon).toFixed(5)}`;
            setLocation(newLocation);
            
            // Re-run analysis with new location to update the address text
            await runAnalysis(photoPreview, newLocation);
            
            toast({ title: "Location Updated", description: "The manual address has been set." });
            setIsLocationDialogOpen(false);
        } else {
            toast({ title: "Geocoding Failed", description: "Could not find coordinates for that address or missing photo.", variant: "destructive" });
        }
      } catch (error: any) {
         toast({ title: "Error", description: error.message, variant: "destructive" });
      } finally {
        setIsGeocoding(false);
      }
  }

  const handleSetMapLocation = async () => {
    if (!selectedMapLocation) {
        toast({ title: "No location selected", description: "Please drag the marker to the correct location.", variant: "destructive"});
        return;
    }

    setIsGeocoding(true);
    try {
        if (photoPreview) {
            const newLocationString = `~${selectedMapLocation.lat.toFixed(5)}, ${selectedMapLocation.lng.toFixed(5)}`;
            setLocation(newLocationString);

            // Fetch address for the new coordinates and update analysis
            await runAnalysis(photoPreview, newLocationString);

            toast({ title: "Location Updated", description: "Location has been set from the map." });
            setIsMapDialogOpen(false);
            setIsLocationDialogOpen(false);
        } else {
             toast({ title: "Image required", description: "Please upload an image before setting a location from the map.", variant: "destructive" });
        }
    } catch (e: any) {
        toast({ title: "Error", description: e.message || "Failed to set map location.", variant: "destructive" });
    } finally {
        setIsGeocoding(false);
    }
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
       toast({ title: "Not logged in", description: "You must be logged in to submit a report.", variant: "destructive" });
       return;
    }
    
    const pincode = user.prefs?.pincode;
    const city = user.prefs?.city;

    if (!location || !analysisResult || !photoFile || !pincode || !city) {
       toast({ title: "Incomplete Report", description: "Please ensure an image is uploaded and all fields are filled.", variant: "destructive" })
      return
    }
    
    setIsSubmitting(true);
    try {
        toast({ title: "Uploading photo...", description: "Please wait while we upload the image."});
        const uploadedFile = await storage.createFile(
            TICKET_PHOTOS_BUCKET_ID,
            ID.unique(),
            photoFile,
            [
              Permission.read(Role.any()),
              Permission.update(Role.user(user.$id)),
              Permission.delete(Role.user(user.$id)),
            ]
        );

        const photoUrl = storage.getFileView(TICKET_PHOTOS_BUCKET_ID, uploadedFile.$id).toString();
        toast({ title: "Photo uploaded!", description: "Finalizing your report."});

        const result = await processIssueSubmission(analysisResult, location, user.$id, pincode, city, photoUrl);
        
        toast({
            title: "Report Submitted!",
            description: "Your report has been successfully created.",
        });

        router.push(`/dashboard/issues/${result.newTicketId}`);

    } catch (error: any) {
        console.error("Failed to submit report:", error);
        toast({
            title: "Submission Failed",
            description: error.message || "There was an error processing your report. Please try again.",
            variant: "destructive",
        });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditAnalysis = (field: keyof AnalyzeIssueOutput, value: string) => {
    if (analysisResult) {
        setAnalysisResult({...analysisResult, [field]: value});
    }
  }

  const initialMapCenter = () => {
    if (location) {
        const match = location.match(/~(-?\d+\.\d+), (-?\d+\.\d+)/);
        if (match) {
            return { lat: parseFloat(match[1]), lng: parseFloat(match[2]) };
        }
    }
    return { lat: 20.5937, lng: 78.9629 }; // Default to India center
  };

  return (
      <div className="w-full max-w-6xl mx-auto px-3 sm:px-4 md:px-6">
        <Card className="w-full">
          <CardHeader className="pb-4 sm:pb-6">
            <CardTitle className="text-lg sm:text-xl md:text-2xl">New Report</CardTitle>
            <CardDescription className="text-sm sm:text-base">
              Upload a photo of the issue. We'll fetch your location and our AI will pre-fill the details.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-3 sm:px-6">
              <form onSubmit={handleSubmit} className="space-y-6 lg:space-y-8">
                  
                  {/* Mobile: Single Column Layout */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
                    
                    {/* Image Upload Section */}
                    <div className="space-y-3 sm:space-y-4 order-1">
                      <Label htmlFor="issue-photo" className="text-sm sm:text-base font-medium">Photo</Label>
                      <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileChange} className="hidden" id="issue-photo"/>
                      
                      <div
                        className={cn(
                          "relative flex flex-col items-center justify-center w-full aspect-video border-2 border-dashed rounded-lg bg-muted transition-colors",
                          photoPreview && "border-solid bg-black"
                        )}
                      >
                        {photoPreview ? (
                          <Image src={photoPreview} alt="Issue preview" layout="fill" className="object-contain rounded-lg" />
                        ) : (
                           <div className="text-center p-3 sm:p-4 md:p-6 space-y-3 sm:space-y-4">
                              <p className="font-semibold text-sm sm:text-base">Add a photo of the issue</p>
                               <div className="flex flex-col gap-3 sm:gap-4 w-full max-w-xs mx-auto">
                                 <Button 
                                   type="button" 
                                   variant="outline" 
                                   className="w-full h-10 sm:h-11 text-sm" 
                                   onClick={() => fileInputRef.current?.click()}
                                 >
                                      <ImageIcon className="mr-2 h-4 w-4" />
                                      Upload from Gallery
                                  </Button>

                                  <Dialog open={isCameraDialogOpen} onOpenChange={setIsCameraDialogOpen}>
                                      <DialogTrigger asChild>
                                          <Button type="button" className="w-full h-10 sm:h-11 text-sm">
                                              <Camera className="mr-2 h-4 w-4" />
                                              Use Camera
                                          </Button>
                                      </DialogTrigger>
                                      <DialogContent className="mx-4 sm:mx-0 sm:max-w-xl">
                                          <DialogHeader>
                                              <DialogTitle>Camera Preview</DialogTitle>
                                              <DialogDescription className="text-sm">
                                                  Position the issue in the frame and take a picture.
                                              </DialogDescription>
                                          </DialogHeader>
                                          <div className="relative">
                                              <video ref={videoRef} className="w-full aspect-video rounded-md bg-black" autoPlay muted playsInline />
                                              <canvas ref={photoRef} className="hidden" />
                                          </div>
                                          <DialogFooter>
                                              <Button type="button" onClick={handleTakePicture} disabled={!hasCameraPermission} className="w-full sm:w-auto">
                                                  <Camera className="mr-2 h-4 w-4" />
                                                  Take Picture
                                              </Button>
                                          </DialogFooter>
                                      </DialogContent>
                                  </Dialog>
                              </div>
                           </div>
                        )}
                        {(isLoading || isFetchingLocation) && photoPreview && (
                           <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center rounded-lg">
                              <Loader2 className="w-6 h-6 sm:w-8 sm:h-8 animate-spin text-white"/>
                              <p className="text-white mt-2 text-sm sm:text-base">{isFetchingLocation ? "Getting location..." : "Analyzing..."}</p>
                           </div>
                        )}
                      </div>
                       {error && <p className="text-destructive text-xs sm:text-sm leading-relaxed">{error}</p>}
                    </div>

                    {/* Form Fields Section */}
                     <div className="space-y-4 sm:space-y-6 order-2">
                        <div className="space-y-4 sm:space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="title" className="text-sm sm:text-base font-medium">Title</Label>
                                <Input 
                                    id="title" 
                                    placeholder={isLoading ? "AI is generating a title..." : "e.g., Large pothole on Main St"}
                                    value={analysisResult?.title || ''}
                                    onChange={(e) => handleEditAnalysis('title', e.target.value)}
                                    disabled={!analysisResult || isLoading}
                                    required
                                    className="h-10 sm:h-11 text-sm sm:text-base"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="description" className="text-sm sm:text-base font-medium">Description</Label>
                                <Textarea 
                                    id="description" 
                                    placeholder={isLoading ? "AI is describing the image..." : "A detailed description of the issue visible in the photo."}
                                    value={analysisResult?.description || ''}
                                    onChange={(e) => handleEditAnalysis('description', e.target.value)}
                                    disabled={!analysisResult || isLoading}
                                    required
                                    className="min-h-[100px] sm:min-h-[120px] resize-none text-sm sm:text-base"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="location" className="text-sm sm:text-base font-medium">Location</Label>
                                <div className="flex items-center h-10 sm:h-11 w-full rounded-md border border-input bg-muted px-3 text-sm sm:text-base">
                                    <MapPin className="w-4 h-4 mr-2 text-muted-foreground flex-shrink-0"/>
                                    <span className="flex-1 text-muted-foreground truncate">
                                        {isFetchingLocation 
                                            ? "Fetching location..." 
                                            : analysisResult?.address || location || 'Awaiting location...'
                                        }
                                    </span>
                                    <Dialog open={isLocationDialogOpen} onOpenChange={setIsLocationDialogOpen}>
                                        <DialogTrigger asChild>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                disabled={isLoading || !photoPreview}
                                                className="w-8 h-8 -mr-2 flex-shrink-0"
                                            >
                                                <Edit className="w-4 h-4" />
                                                <span className="sr-only">Edit location</span>
                                            </Button>
                                        </DialogTrigger>
                                    <DialogContent className="mx-4 sm:mx-0 sm:max-w-lg">
                                        <DialogHeader>
                                            <DialogTitle className="text-base sm:text-lg">Edit Location</DialogTitle>
                                            <DialogDescription className="text-sm">
                                                You can use your device's current location, choose from a map, or enter a custom address below.
                                            </DialogDescription>
                                        </DialogHeader>
                                        <div className="space-y-3 sm:space-y-4">
                                            <Button type="button" onClick={handleRefetchAddress} className="w-full h-10 sm:h-11 text-sm">
                                                <RefreshCw className="mr-2 h-4 w-4" /> Use Current Location
                                            </Button>

                                            <Dialog open={isMapDialogOpen} onOpenChange={setIsMapDialogOpen}>
                                                <DialogTrigger asChild>
                                                    <Button type="button" variant="outline" className="w-full h-10 sm:h-11 text-sm">
                                                        <Map className="mr-2 h-4 w-4" /> Choose from Map
                                                    </Button>
                                                </DialogTrigger>
                                                <DialogContent className="mx-4 sm:mx-0 sm:max-w-3xl">
                                                    <DialogHeader>
                                                        <DialogTitle className="text-base sm:text-lg">Select Location on Map</DialogTitle>
                                                        <DialogDescription className="text-sm">
                                                            Drag the marker to the exact location of the issue.
                                                        </DialogDescription>
                                                    </DialogHeader>
                                                    <div className="h-[300px] sm:h-[400px] w-full">
                                                        <LocationPickerMap
                                                            center={initialMapCenter()}
                                                            onLocationChange={setSelectedMapLocation}
                                                        />
                                                    </div>
                                                    <DialogFooter className="flex-col sm:flex-row gap-2 sm:gap-0">
                                                        <DialogClose asChild><Button variant="ghost" className="w-full sm:w-auto">Cancel</Button></DialogClose>
                                                        <Button type="button" onClick={handleSetMapLocation} disabled={isGeocoding} className="w-full sm:w-auto">
                                                            {isGeocoding && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                                            Set Location
                                                        </Button>
                                                    </DialogFooter>
                                                </DialogContent>
                                            </Dialog>


                                            <div className="relative">
                                                <div className="absolute inset-0 flex items-center">
                                                    <span className="w-full border-t" />
                                                </div>
                                                <div className="relative flex justify-center text-xs uppercase">
                                                    <span className="bg-background px-2 text-muted-foreground">Or</span>
                                                </div>
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor="manual-address" className="text-sm font-medium">Custom Address</Label>
                                                <Input 
                                                    id="manual-address" 
                                                    placeholder="e.g., 123 Main St, Anytown"
                                                    value={manualAddress}
                                                    onChange={(e) => setManualAddress(e.target.value)}
                                                    className="h-10 sm:h-11 text-sm sm:text-base"
                                                />
                                            </div>
                                        </div>
                                        <DialogFooter className="flex-col sm:flex-row gap-2 sm:gap-0">
                                            <DialogClose asChild><Button variant="ghost" className="w-full sm:w-auto">Cancel</Button></DialogClose>
                                            <Button type="button" onClick={handleUseManualAddress} disabled={isGeocoding} className="w-full sm:w-auto">
                                                {isGeocoding && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                                Set Address
                                            </Button>
                                        </DialogFooter>
                                    </DialogContent>
                                </Dialog>
                            </div>
                        </div>
                    </div>
                </div>
                  </div>
                    
                  <div className="pt-4 sm:pt-6 lg:pt-8">
                    <Button 
                      type="submit" 
                      size="lg" 
                      disabled={isLoading || isSubmitting || !analysisResult || !location}
                      className="w-full sm:w-auto sm:ml-auto sm:flex h-11 sm:h-12 text-sm sm:text-base font-medium"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Submitting...
                        </>
                      ) : (
                        <>
                          <FileText className="mr-2 h-4 w-4" />
                          Submit Report
                        </>
                      )}
                    </Button>
                  </div>
              </form>
          </CardContent>
        </Card>
      </div>
  );
}

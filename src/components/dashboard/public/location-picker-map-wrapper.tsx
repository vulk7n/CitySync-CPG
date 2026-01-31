"use client";

import dynamic from 'next/dynamic';
import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';

// Dynamically import the reliable map component to prevent SSR issues
const LocationPickerMapReliable = dynamic(
  () => import('./location-picker-map-reliable'),
  {
    loading: () => (
      <div className="relative h-[400px] w-full rounded-lg overflow-hidden border bg-muted/50 flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-sm text-muted-foreground">Loading map...</span>
        </div>
      </div>
    ),
    ssr: false
  }
);

interface LocationPickerMapWrapperProps {
  center: { lat: number; lng: number };
  onLocationChange: (pos: { lat: number; lng: number }) => void;
}

export default function LocationPickerMapWrapper({ 
  center, 
  onLocationChange 
}: LocationPickerMapWrapperProps) {
  const [isClient, setIsClient] = useState(false);
  const [key, setKey] = useState(0);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Force re-mount if there's an error
  const handleMapError = () => {
    setHasError(false);
    setKey(prev => prev + 1);
  };

  // Error boundary effect
  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      if (event.message.includes('Map container') || event.message.includes('mapRef')) {
        setHasError(true);
        console.error('Map error caught:', event.message);
      }
    };
    
    window.addEventListener('error', handleError);
    return () => window.removeEventListener('error', handleError);
  }, []);

  if (!isClient) {
    return (
      <div className="relative h-[400px] w-full rounded-lg overflow-hidden border bg-muted/50 flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-sm text-muted-foreground">Initializing map...</span>
        </div>
      </div>
    );
  }

  if (hasError) {
    return (
      <div className="relative h-[400px] w-full rounded-lg overflow-hidden border bg-muted/50 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="text-muted-foreground">
            <svg className="w-12 h-12 mx-auto mb-2 text-muted-foreground/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-1.447-.894L15 4m0 13V4m-6 3l6-3" />
            </svg>
            <p className="text-sm">Map failed to load</p>
          </div>
          <button
            onClick={handleMapError}
            className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="relative">
        <LocationPickerMapReliable
          center={center}
          onLocationChange={onLocationChange}
        />
      </div>
      
      {/* Error recovery button - only visible if there are issues */}
      <div className="mt-2 text-center">
        <button
          onClick={handleMapError}
          className="text-xs text-muted-foreground hover:text-foreground underline"
        >
          Reset map if not working properly
        </button>
      </div>
    </div>
  );
}
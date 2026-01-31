"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import L from "leaflet";
import { LocateFixed } from "lucide-react";

// Custom icon
const customIcon = new L.Icon({
  iconUrl: "https://i.ibb.co/MyfXFdqG/gps.png",
  iconSize: [40, 40],
  iconAnchor: [20, 40],
  popupAnchor: [0, -40],
});

export default function LocationPickerMapStable({
  center,
  onLocationChange,
}: {
  center: { lat: number; lng: number };
  onLocationChange: (pos: { lat: number; lng: number }) => void;
}) {
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const [isMapReady, setIsMapReady] = useState(false);
  const [position, setPosition] = useState(center);

  // Initialize map only once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return; // Already initialized or container not ready
    }

    try {
      // Create map instance
      const map = L.map(containerRef.current, {
        center: [center.lat, center.lng],
        zoom: 15,
        scrollWheelZoom: true,
      });

      // Add tile layer
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);

      // Create draggable marker
      const marker = L.marker([center.lat, center.lng], {
        icon: customIcon,
        draggable: true,
      }).addTo(map);

      // Add event listeners
      marker.on('dragend', () => {
        const newPos = marker.getLatLng();
        const coords = { lat: newPos.lat, lng: newPos.lng };
        setPosition(coords);
        onLocationChange(coords);
      });

      map.on('click', (e) => {
        const coords = { lat: e.latlng.lat, lng: e.latlng.lng };
        marker.setLatLng(e.latlng);
        setPosition(coords);
        onLocationChange(coords);
      });

      // Store references
      mapRef.current = map;
      markerRef.current = marker;
      setIsMapReady(true);

      console.log('Map initialized successfully');

    } catch (error) {
      console.error('Error initializing map:', error);
    }

    // Cleanup function
    return () => {
      if (mapRef.current) {
        try {
          mapRef.current.remove();
        } catch (error) {
          console.warn('Error cleaning up map:', error);
        }
        mapRef.current = null;
        markerRef.current = null;
        setIsMapReady(false);
      }
    };
  }, []); // Empty dependency array - initialize only once

  // Update map center when prop changes
  useEffect(() => {
    if (isMapReady && mapRef.current && markerRef.current) {
      setPosition(center);
      mapRef.current.setView([center.lat, center.lng], mapRef.current.getZoom(), { animate: true });
      markerRef.current.setLatLng([center.lat, center.lng]);
    }
  }, [center, isMapReady]);

  const handleRecenter = useCallback(() => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by this browser.');
      return;
    }

    const options = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 60000
    };

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        
        setPosition(coords);
        onLocationChange(coords);
        
        if (mapRef.current && markerRef.current) {
          mapRef.current.flyTo([coords.lat, coords.lng], 15);
          markerRef.current.setLatLng([coords.lat, coords.lng]);
        }
      },
      (error) => {
        console.error('Geolocation error:', error);
        let message = 'Could not get your current location. ';
        
        switch (error.code) {
          case error.PERMISSION_DENIED:
            message += 'Please enable location permissions in your browser.';
            break;
          case error.POSITION_UNAVAILABLE:
            message += 'Location information is unavailable.';
            break;
          case error.TIMEOUT:
            message += 'Location request timed out.';
            break;
          default:
            message += 'An unknown error occurred.';
            break;
        }
        
        alert(message);
      },
      options
    );
  }, [onLocationChange]);

  return (
    <div className="relative h-[400px] w-full rounded-lg overflow-hidden border">
      <div
        ref={containerRef}
        className="h-full w-full"
        style={{ height: "100%", width: "100%" }}
      />
      
      {!isMapReady && (
        <div className="absolute inset-0 bg-muted/50 flex items-center justify-center">
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <span className="text-sm text-muted-foreground">Loading map...</span>
          </div>
        </div>
      )}

      <button
        onClick={handleRecenter}
        className="absolute top-2 right-2 z-[1000] bg-background/80 p-2 rounded-full shadow-md hover:bg-background transition-colors"
        title="Recenter to my location"
        disabled={!isMapReady}
      >
        <LocateFixed className="w-5 h-5 text-foreground" />
      </button>
    </div>
  );
}
"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import L from "leaflet";
import { LocateFixed, Loader2 } from "lucide-react";

// Fix for default markers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom icon
const customIcon = new L.Icon({
  iconUrl: "https://i.ibb.co/MyfXFdqG/gps.png",
  iconSize: [40, 40],
  iconAnchor: [20, 40],
  popupAnchor: [0, -40],
});

export default function LocationPickerMapReliable({
  center,
  onLocationChange,
}: {
  center: { lat: number; lng: number };
  onLocationChange: (pos: { lat: number; lng: number }) => void;
}) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [position, setPosition] = useState(center);
  const [error, setError] = useState<string | null>(null);

  // Initialize map when container is ready
  const initializeMap = useCallback(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) {
      return;
    }

    try {
      // Ensure container has dimensions
      const container = mapContainerRef.current;
      const rect = container.getBoundingClientRect();

      if (rect.width === 0 || rect.height === 0) {
        console.log('Container not ready, dimensions:', rect.width, 'x', rect.height);
        // Retry after a short delay
        setTimeout(initializeMap, 100);
        return;
      }

      console.log('Creating map with container dimensions:', rect.width, 'x', rect.height);

      // Initialize map
      const map = L.map(container, {
        center: [center.lat, center.lng],
        zoom: 15,
        zoomControl: true,
        scrollWheelZoom: true,
      });
      
      // Add debug event listeners
      map.on('ready', () => console.log('Map ready'));
      map.on('load', () => console.log('Map loaded'));
      map.on('click', () => console.log('Map click event detected'));

      // Add tile layer
      const tileLayer = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      });

      tileLayer.addTo(map);

      // Create marker
      const marker = L.marker([center.lat, center.lng], {
        icon: customIcon,
        draggable: true,
      });

      marker.addTo(map);

      // Add event listeners for marker
      marker.on('dragstart', () => {
        console.log('Marker drag started');
      });
      
      marker.on('drag', () => {
        console.log('Marker being dragged');
      });
      
      marker.on('dragend', () => {
        const newPos = marker.getLatLng();
        const coords = { lat: newPos.lat, lng: newPos.lng };
        console.log('Marker drag ended at:', coords);
        
        setPosition(coords);
        onLocationChange(coords);
        
        // Center map on new position
        map.panTo(newPos);
      });

      map.on('click', (e: L.LeafletMouseEvent) => {
        const coords = { lat: e.latlng.lat, lng: e.latlng.lng };
        console.log('Map clicked at:', coords);
        
        // Update marker position with animation
        marker.setLatLng(e.latlng);
        
        // Pan to the new location
        map.panTo(e.latlng);
        
        // Update state
        setPosition(coords);
        onLocationChange(coords);
        
        // Visual feedback - briefly highlight the marker
        marker.bounce?.();
      });

      // Store references
      mapInstanceRef.current = map;
      markerRef.current = marker;
      setIsMapLoaded(true);
      setError(null);

      console.log('Map initialized successfully');

    } catch (err) {
      console.error('Failed to initialize map:', err);
      setError(err instanceof Error ? err.message : 'Failed to initialize map');
    }
  }, [center, onLocationChange]);

  // Effect to initialize map
  useEffect(() => {
    // Wait for the container to be mounted and visible
    const checkAndInitialize = () => {
      if (!mapContainerRef.current) {
        setTimeout(checkAndInitialize, 50);
        return;
      }

      // Check if container is visible
      const rect = mapContainerRef.current.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        initializeMap();
      } else {
        // Wait for container to become visible
        setTimeout(checkAndInitialize, 100);
      }
    };

    // Small delay to ensure DOM is ready
    const timeoutId = setTimeout(checkAndInitialize, 200);

    return () => {
      clearTimeout(timeoutId);
      
      // Cleanup map
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.remove();
        } catch (e) {
          console.warn('Error cleaning up map:', e);
        }
        mapInstanceRef.current = null;
        markerRef.current = null;
      }
    };
  }, [initializeMap]);

  // Update map when center changes
  useEffect(() => {
    if (isMapLoaded && mapInstanceRef.current && markerRef.current) {
      setPosition(center);
      mapInstanceRef.current.setView([center.lat, center.lng], mapInstanceRef.current.getZoom());
      markerRef.current.setLatLng([center.lat, center.lng]);
    }
  }, [center, isMapLoaded]);

  // Handle geolocation
  const handleRecenter = useCallback(() => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by this browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        
        setPosition(coords);
        onLocationChange(coords);
        
        if (mapInstanceRef.current && markerRef.current) {
          mapInstanceRef.current.flyTo([coords.lat, coords.lng], 15);
          markerRef.current.setLatLng([coords.lat, coords.lng]);
        }
      },
      (error) => {
        let message = 'Could not get your current location. ';
        
        switch (error.code) {
          case error.PERMISSION_DENIED:
            message += 'Please enable location permissions in your browser settings.';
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
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 300000
      }
    );
  }, [onLocationChange]);

  if (error) {
    return (
      <div className="relative h-[400px] w-full rounded-lg overflow-hidden border bg-muted/50 flex items-center justify-center">
        <div className="text-center space-y-4 p-4">
          <div className="text-muted-foreground">
            <svg className="w-12 h-12 mx-auto mb-2 text-muted-foreground/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
            <p className="text-sm mb-2">Map failed to load</p>
            <p className="text-xs text-muted-foreground/75">{error}</p>
          </div>
          <button
            onClick={() => {
              setError(null);
              setIsMapLoaded(false);
              setTimeout(initializeMap, 500);
            }}
            className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-[400px] w-full rounded-lg overflow-hidden border">
      <div
        ref={mapContainerRef}
        className="h-full w-full cursor-crosshair relative"
        style={{ 
          height: "100%", 
          width: "100%",
          zIndex: 1,
          minHeight: '400px',
          minWidth: '100%'
        }}
        title="Click anywhere to place the pin"
      />
      
      {!isMapLoaded && (
        <div className="absolute inset-0 bg-muted/50 flex items-center justify-center">
          <div className="flex items-center space-x-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-sm text-muted-foreground">Loading map...</span>
          </div>
        </div>
      )}
      
      {/* Instructions overlay */}
      {isMapLoaded && (
        <div className="absolute bottom-2 left-2 bg-background/90 px-3 py-2 rounded-md shadow-sm">
          <p className="text-xs text-muted-foreground flex items-center gap-2">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18l8.5-5L5 8v10z" />
            </svg>
            Click anywhere to drop pin • Drag pin to move
          </p>
        </div>
      )}

      <button
        onClick={handleRecenter}
        className="absolute top-2 right-2 z-[1000] bg-background/80 p-2 rounded-full shadow-md hover:bg-background transition-colors disabled:opacity-50"
        title="Recenter to my location"
        disabled={!isMapLoaded}
      >
        <LocateFixed className="w-5 h-5 text-foreground" />
      </button>
    </div>
  );
}
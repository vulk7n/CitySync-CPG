"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import L from "leaflet";
import { LocateFixed, Loader2 } from "lucide-react";

// Global map instance storage to prevent multiple initializations
const globalMapState = {
  instance: null as L.Map | null,
  container: null as HTMLElement | null,
  isInitializing: false,
  callbacks: new Set<(map: L.Map) => void>(),
};

// Custom icon
const customIcon = new L.Icon({
  iconUrl: "https://i.ibb.co/MyfXFdqG/gps.png",
  iconSize: [40, 40],
  iconAnchor: [20, 40],
  popupAnchor: [0, -40],
});

export default function LocationPickerMapUltimate({
  center,
  onLocationChange,
}: {
  center: { lat: number; lng: number };
  onLocationChange: (pos: { lat: number; lng: number }) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const [isMapReady, setIsMapReady] = useState(false);
  const [position, setPosition] = useState(center);
  const [error, setError] = useState<string | null>(null);
  const [containerVisible, setContainerVisible] = useState(false);

  // Initialize map with singleton pattern
  const initializeMap = useCallback(async () => {
    if (!containerRef.current) {
      console.warn('Container ref not ready, retrying...');
      setTimeout(() => initializeMap(), 100);
      return;
    }

    // Check if container is actually mounted in DOM
    if (!containerRef.current.offsetParent && !document.body.contains(containerRef.current)) {
      console.warn('Container not in DOM yet, retrying...');
      setTimeout(() => initializeMap(), 100);
      return;
    }
    
    // If we already have a global map instance, reuse it
    if (globalMapState.instance && globalMapState.container) {
      try {
        // Move the existing map to our container
        const existingContainer = globalMapState.container;
        const newContainer = containerRef.current;
        
        // Clear our container first
        newContainer.innerHTML = '';
        
        // Move all children from old container to new container
        while (existingContainer.firstChild) {
          newContainer.appendChild(existingContainer.firstChild);
        }
        
        globalMapState.container = newContainer;
        
        // Update the map's container reference
        globalMapState.instance._container = newContainer;
        
        // Invalidate size to trigger a redraw
        setTimeout(() => {
          if (globalMapState.instance) {
            globalMapState.instance.invalidateSize();
            globalMapState.instance.setView([center.lat, center.lng], 15);
          }
        }, 100);
        
        setIsMapReady(true);
        return;
      } catch (error) {
        console.warn('Failed to reuse existing map, creating new one:', error);
        globalMapState.instance = null;
        globalMapState.container = null;
      }
    }

    // Prevent multiple simultaneous initializations
    if (globalMapState.isInitializing) {
      return new Promise<void>((resolve) => {
        globalMapState.callbacks.add(() => resolve());
      });
    }

    globalMapState.isInitializing = true;

    try {
      // Validate container dimensions
      const container = containerRef.current;
      const rect = container.getBoundingClientRect();
      
      if (rect.width === 0 || rect.height === 0) {
        console.warn('Container has zero dimensions, retrying...');
        setTimeout(() => initializeMap(), 200);
        globalMapState.isInitializing = false;
        return;
      }

      // Create a unique container ID to avoid conflicts
      const containerId = `map-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      container.id = containerId;
      
      console.log('Initializing map with container dimensions:', rect.width, 'x', rect.height);

      // Create map instance with Leaflet directly
      const map = L.map(container, {
        center: [center.lat, center.lng],
        zoom: 15,
        scrollWheelZoom: true,
        zoomControl: true,
        attributionControl: true,
      });

      // Add tile layer
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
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

      map.on('click', (e: L.LeafletMouseEvent) => {
        const coords = { lat: e.latlng.lat, lng: e.latlng.lng };
        marker.setLatLng(e.latlng);
        setPosition(coords);
        onLocationChange(coords);
      });

      // Store global references
      globalMapState.instance = map;
      globalMapState.container = containerRef.current;
      globalMapState.isInitializing = false;
      
      // Store marker reference
      markerRef.current = marker;
      
      setIsMapReady(true);
      setError(null);

      // Notify any waiting callbacks
      globalMapState.callbacks.forEach(callback => callback(map));
      globalMapState.callbacks.clear();

      console.log('Map initialized successfully with ID:', containerId);

    } catch (err) {
      console.error('Error initializing map:', err);
      setError(err instanceof Error ? err.message : 'Failed to initialize map');
      globalMapState.isInitializing = false;
      globalMapState.callbacks.clear();
    }
  }, [center, onLocationChange]);

  // Initialize map on mount with retry mechanism
  useEffect(() => {
    let retryCount = 0;
    const maxRetries = 5;
    
    const attemptInitialization = () => {
      if (retryCount >= maxRetries) {
        setError('Failed to initialize map after multiple attempts');
        return;
      }
      
      retryCount++;
      console.log(`Map initialization attempt ${retryCount}/${maxRetries}`);
      
      // Wait for DOM to be fully ready
      if (document.readyState === 'loading') {
        setTimeout(attemptInitialization, 100);
        return;
      }
      
      initializeMap().catch((err) => {
        console.warn(`Initialization attempt ${retryCount} failed:`, err);
        if (retryCount < maxRetries) {
          setTimeout(attemptInitialization, 500 * retryCount); // Exponential backoff
        } else {
          setError('Map initialization failed after all retries');
        }
      });
    };
    
    const timeoutId = setTimeout(attemptInitialization, 200); // Longer initial delay
    return () => clearTimeout(timeoutId);
  }, [initializeMap]);

  // Use intersection observer to detect when container becomes visible
  useEffect(() => {
    if (!containerRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry.isIntersecting) {
          setContainerVisible(true);
          console.log('Container became visible');
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(containerRef.current);

    return () => {
      observer.disconnect();
    };
  }, []);

  // Update map center when prop changes
  useEffect(() => {
    if (isMapReady && globalMapState.instance && markerRef.current) {
      setPosition(center);
      globalMapState.instance.setView([center.lat, center.lng], globalMapState.instance.getZoom(), { animate: true });
      markerRef.current.setLatLng([center.lat, center.lng]);
    }
  }, [center, isMapReady]);

  const handleRecenter = useCallback(() => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by this browser.');
      return;
    }

    const options: PositionOptions = {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 300000, // 5 minutes
    };

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        
        setPosition(coords);
        onLocationChange(coords);
        
        if (globalMapState.instance && markerRef.current) {
          globalMapState.instance.flyTo([coords.lat, coords.lng], 15);
          markerRef.current.setLatLng([coords.lat, coords.lng]);
        }
      },
      (error) => {
        console.error('Geolocation error:', error);
        let message = 'Could not get your current location. ';
        
        switch (error.code) {
          case error.PERMISSION_DENIED:
            message += 'Please enable location permissions in your browser settings and refresh the page.';
            break;
          case error.POSITION_UNAVAILABLE:
            message += 'Location information is unavailable. Please try again.';
            break;
          case error.TIMEOUT:
            message += 'Location request timed out. Please try again.';
            break;
          default:
            message += `An error occurred (${error.message}).`;
            break;
        }
        
        alert(message);
      },
      options
    );
  }, [onLocationChange]);

  const handleRetry = useCallback(() => {
    setError(null);
    setIsMapReady(false);
    // Clear global state to force re-initialization
    if (globalMapState.instance) {
      try {
        globalMapState.instance.remove();
      } catch (e) {
        console.warn('Error removing existing map:', e);
      }
    }
    globalMapState.instance = null;
    globalMapState.container = null;
    globalMapState.isInitializing = false;
    
    // Retry initialization
    setTimeout(initializeMap, 500);
  }, [initializeMap]);

  if (error) {
    return (
      <div className="relative h-[400px] w-full rounded-lg overflow-hidden border bg-muted/50 flex items-center justify-center">
        <div className="text-center space-y-4 p-4">
          <div className="text-muted-foreground">
            <svg className="w-12 h-12 mx-auto mb-2 text-muted-foreground/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
            <p className="text-sm mb-2">Map failed to initialize</p>
            <p className="text-xs text-muted-foreground/75">{error}</p>
          </div>
          <button
            onClick={handleRetry}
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
        ref={containerRef}
        className="h-full w-full"
        style={{ height: "100%", width: "100%" }}
      />
      
      {!isMapReady && (
        <div className="absolute inset-0 bg-muted/50 flex items-center justify-center">
          <div className="flex items-center space-x-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-sm text-muted-foreground">Loading map...</span>
          </div>
        </div>
      )}

      <button
        onClick={handleRecenter}
        className="absolute top-2 right-2 z-[1000] bg-background/80 p-2 rounded-full shadow-md hover:bg-background transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        title="Recenter to my location"
        disabled={!isMapReady}
      >
        <LocateFixed className="w-5 h-5 text-foreground" />
      </button>
    </div>
  );
}
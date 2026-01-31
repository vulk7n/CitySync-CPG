"use client";

import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import L, { LatLng } from "leaflet";
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { LocateFixed } from "lucide-react";

// Custom icon
const customIcon = new L.Icon({
  iconUrl: "https://i.ibb.co/MyfXFdqG/gps.png",
  iconSize: [40, 40],
  iconAnchor: [20, 40],
  popupAnchor: [0, -40],
});

function DraggableMarker({ position, onPositionChange }: { position: { lat: number, lng: number }, onPositionChange: (pos: { lat: number, lng: number }) => void }) {
  const markerRef = useRef<L.Marker>(null);
  const map = useMap();

  useEffect(() => {
    if (markerRef.current) {
      markerRef.current.setLatLng(position);
    }
  }, [position]);

  const eventHandlers = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current;
        if (marker) {
          const newPos = marker.getLatLng();
          onPositionChange({ lat: newPos.lat, lng: newPos.lng });
        }
      },
    }),
    [onPositionChange]
  );

  useMapEvents({
    click(e) {
      onPositionChange({ lat: e.latlng.lat, lng: e.latlng.lng });
      map.setView(e.latlng, map.getZoom());
    },
  });

  return (
    <Marker
      draggable
      eventHandlers={eventHandlers}
      position={position}
      ref={markerRef}
      icon={customIcon}
    />
  );
}

export default function LocationPickerMapInner({
  center,
  onLocationChange,
}: {
  center: { lat: number; lng: number };
  onLocationChange: (pos: { lat: number; lng: number }) => void;
}) {
  const [position, setPosition] = useState(center);
  const [map, setMap] = useState<L.Map | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isMapReady, setIsMapReady] = useState(false);
  const initializingRef = useRef(false);

  // Only use mapKey for major location changes (more than ~1km)
  const mapKey = useMemo(() => {
    const latKey = Math.round(center.lat * 10) / 10;
    const lngKey = Math.round(center.lng * 10) / 10;
    return `location-picker-${latKey}-${lngKey}`;
  }, [center.lat, center.lng]);

  useEffect(() => {
    if (isMapReady && map) {
      setPosition(center);
      // Smoothly pan to new center instead of forcing re-mount
      map.setView([center.lat, center.lng], map.getZoom(), { animate: true });
    } else {
      setPosition(center);
    }
  }, [center, map, isMapReady]);

  useEffect(() => {
    return () => {
      // Cleanup when component unmounts
      if (mapRef.current && typeof mapRef.current.remove === 'function') {
        try {
          // Remove all event listeners first
          if (typeof mapRef.current.off === 'function') {
            mapRef.current.off();
          }
          // Remove the map instance
          mapRef.current.remove();
        } catch (error) {
          console.warn('Error cleaning up map:', error);
        }
      }
      // Reset all refs and state
      mapRef.current = null;
      initializingRef.current = false;
      setIsMapReady(false);
      setMap(null);
    };
  }, []);

  const handlePositionChange = useCallback((pos: { lat: number, lng: number }) => {
    setPosition(pos);
    onLocationChange(pos);
  }, [onLocationChange]);

  const handleMapReady = useCallback((mapInstance: L.Map) => {
    if (initializingRef.current || mapRef.current) {
      return; // Prevent duplicate initialization
    }
    
    try {
      initializingRef.current = true;
      mapRef.current = mapInstance;
      setMap(mapInstance);
      setIsMapReady(true);
      console.log('Map initialized successfully');
    } catch (error) {
      console.error('Error initializing map:', error);
      initializingRef.current = false;
    }
  }, []);

  const handleRecenter = useCallback(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        handlePositionChange(coords);
        if (map && isMapReady) {
          map.flyTo([coords.lat, coords.lng], 15);
        }
      }, (error) => {
        console.error('Error getting current position:', error);
        alert('Could not get your current location. Please check your browser permissions.');
      });
    } else {
      alert('Geolocation is not supported by this browser.');
    }
  }, [handlePositionChange, map, isMapReady]);

  return (
    <div ref={containerRef} className="relative h-[400px] w-full rounded-lg overflow-hidden border">
      <MapContainer
        key="location-picker-map" // Use stable key
        center={position}
        zoom={15}
        whenReady={handleMapReady}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        <DraggableMarker position={position} onPositionChange={handlePositionChange} />
      </MapContainer>

      <button
        onClick={handleRecenter}
        className="absolute top-2 right-2 z-[401] bg-background/80 p-2 rounded-full shadow-md hover:bg-background"
        title="Recenter to my location"
      >
        <LocateFixed className="w-5 h-5 text-foreground" />
      </button>
    </div>
  );
}

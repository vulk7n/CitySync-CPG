"use client";

import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import L from "leaflet";
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { LocateFixed } from "lucide-react";

// Custom icon
const customIcon = new L.Icon({
  iconUrl: "https://i.ibb.co/MyfXFdqG/gps.png",
  iconSize: [40, 40],
  iconAnchor: [20, 40],
  popupAnchor: [0, -40],
});

function DraggableMarker({ 
  position, 
  onPositionChange 
}: { 
  position: { lat: number, lng: number }, 
  onPositionChange: (pos: { lat: number, lng: number }) => void 
}) {
  const markerRef = useRef<L.Marker>(null);
  const map = useMap();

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

export default function LocationPickerMapSimple({
  center,
  onLocationChange,
}: {
  center: { lat: number; lng: number };
  onLocationChange: (pos: { lat: number; lng: number }) => void;
}) {
  const [position, setPosition] = useState(center);
  const [map, setMap] = useState<L.Map | null>(null);

  // Update position when center changes
  useEffect(() => {
    setPosition(center);
    if (map) {
      map.setView([center.lat, center.lng], map.getZoom(), { animate: true });
    }
  }, [center, map]);

  const handlePositionChange = useCallback((pos: { lat: number, lng: number }) => {
    setPosition(pos);
    onLocationChange(pos);
  }, [onLocationChange]);

  const handleRecenter = useCallback(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        handlePositionChange(coords);
        if (map) {
          map.flyTo([coords.lat, coords.lng], 15);
        }
      }, (error) => {
        console.error('Error getting current position:', error);
        alert('Could not get your current location. Please check your browser permissions.');
      });
    } else {
      alert('Geolocation is not supported by this browser.');
    }
  }, [handlePositionChange, map]);

  return (
    <div className="relative h-[400px] w-full rounded-lg overflow-hidden border">
      <MapContainer
        center={position}
        zoom={15}
        whenReady={setMap}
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
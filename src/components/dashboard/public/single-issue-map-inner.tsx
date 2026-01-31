"use client";

import { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import { Loader2 } from 'lucide-react';

// Fix for default markers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const customIcon = new L.Icon({
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    shadowSize: [41, 41]
});

interface SingleIssueMapProps {
    lat: number;
    lon: number;
    title?: string;
}

export default function SingleIssueMapInner({ lat, lon, title = "Issue Location" }: SingleIssueMapProps) {
    const mapContainerRef = useRef<HTMLDivElement>(null);
    const mapInstanceRef = useRef<L.Map | null>(null);
    const [isMapLoaded, setIsMapLoaded] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Validate coordinates
    if (typeof lat !== 'number' || typeof lon !== 'number' || isNaN(lat) || isNaN(lon)) {
        console.error("Invalid lat/lon provided to Map component", { lat, lon });
        return (
            <div className="h-full w-full bg-muted flex items-center justify-center text-destructive">
                <p className="text-sm">Invalid location data</p>
            </div>
        );
    }

    // Initialize map
    const initializeMap = useCallback(() => {
        if (!mapContainerRef.current || mapInstanceRef.current) {
            return;
        }

        try {
            // Ensure container has dimensions
            const container = mapContainerRef.current;
            const rect = container.getBoundingClientRect();

            if (rect.width === 0 || rect.height === 0) {
                console.log('Single issue map container not ready, retrying...');
                setTimeout(initializeMap, 100);
                return;
            }

            console.log('Creating single issue map with dimensions:', rect.width, 'x', rect.height);

            // Initialize map
            const map = L.map(container, {
                center: [lat, lon],
                zoom: 16,
                zoomControl: true,
                scrollWheelZoom: false,
                dragging: true,
                touchZoom: true,
                doubleClickZoom: true,
                boxZoom: true,
            });

            // Add tile layer
            L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
                maxZoom: 19,
            }).addTo(map);

            // Add marker with popup
            const marker = L.marker([lat, lon], {
                icon: customIcon,
            }).addTo(map);

            // Add popup
            marker.bindPopup(title).openPopup();

            // Add click handler to open Google Maps
            marker.on('click', () => {
                const googleMapsUrl = `https://www.google.com/maps?q=${lat},${lon}`;
                window.open(googleMapsUrl, '_blank');
            });

            // Store reference
            mapInstanceRef.current = map;
            setIsMapLoaded(true);
            setError(null);

            console.log('Single issue map initialized successfully');

        } catch (err) {
            console.error('Failed to initialize single issue map:', err);
            setError(err instanceof Error ? err.message : 'Failed to initialize map');
        }
    }, [lat, lon, title]);

    // Initialize map on mount
    useEffect(() => {
        const checkAndInitialize = () => {
            if (!mapContainerRef.current) {
                setTimeout(checkAndInitialize, 50);
                return;
            }

            const rect = mapContainerRef.current.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
                initializeMap();
            } else {
                setTimeout(checkAndInitialize, 100);
            }
        };

        const timeoutId = setTimeout(checkAndInitialize, 200);

        return () => {
            clearTimeout(timeoutId);
            
            // Cleanup map
            if (mapInstanceRef.current) {
                try {
                    mapInstanceRef.current.remove();
                } catch (e) {
                    console.warn('Error cleaning up single issue map:', e);
                }
                mapInstanceRef.current = null;
            }
        };
    }, [initializeMap]);

    // Update map when coordinates change
    useEffect(() => {
        if (isMapLoaded && mapInstanceRef.current) {
            mapInstanceRef.current.setView([lat, lon], 16);
            
            // Clear existing markers and add new one
            mapInstanceRef.current.eachLayer((layer) => {
                if (layer instanceof L.Marker) {
                    mapInstanceRef.current?.removeLayer(layer);
                }
            });
            
            const marker = L.marker([lat, lon], {
                icon: customIcon,
            }).addTo(mapInstanceRef.current);
            
            marker.bindPopup(title).openPopup();
            
            marker.on('click', () => {
                const googleMapsUrl = `https://www.google.com/maps?q=${lat},${lon}`;
                window.open(googleMapsUrl, '_blank');
            });
        }
    }, [lat, lon, title, isMapLoaded]);

    if (error) {
        return (
            <div className="h-full w-full bg-muted flex items-center justify-center">
                <div className="text-center space-y-2">
                    <p className="text-sm text-muted-foreground">Failed to load map</p>
                    <button
                        onClick={() => {
                            setError(null);
                            setIsMapLoaded(false);
                            setTimeout(initializeMap, 500);
                        }}
                        className="px-3 py-1 text-xs bg-primary text-primary-foreground rounded hover:bg-primary/90"
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="h-full w-full relative">
            <div
                ref={mapContainerRef}
                className="h-full w-full"
                style={{ 
                    height: '100%', 
                    width: '100%', 
                    minHeight: '300px', 
                    borderRadius: '0.5rem'
                }}
            />
            
            {!isMapLoaded && (
                <div className="absolute inset-0 bg-muted/50 flex items-center justify-center rounded-lg">
                    <div className="flex items-center space-x-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span className="text-sm text-muted-foreground">Loading map...</span>
                    </div>
                </div>
            )}
            
            {isMapLoaded && (
                <div className="absolute bottom-2 right-2 bg-background/90 px-2 py-1 rounded text-xs text-muted-foreground">
                    Click to open in Google Maps
                </div>
            )}
        </div>
    );
}

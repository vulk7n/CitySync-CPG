
"use client";

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet.markercluster';
import { Ticket } from '@/lib/database';
import { Popup } from 'react-leaflet';

type MapProps = {
  lat: number;
  lon: number;
  tickets: Ticket[];
};

const Map: React.FC<MapProps> = ({ lat, lon, tickets }) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);

  // Guard against invalid coordinates passed as props
  if (typeof lat !== 'number' || typeof lon !== 'number' || isNaN(lat) || isNaN(lon)) {
    console.error("Invalid lat/lon provided to Map component", { lat, lon });
    return null;
  }

  useEffect(() => {
    // Ensure this code runs only on the client and the container is available
    if (typeof window !== 'undefined' && mapContainerRef.current) {
      // Prevent re-initializing the map
      if (mapRef.current) return;

      // Define custom icon
      const customIcon = new L.Icon({
        iconUrl: 'https://i.ibb.co/MyfXFdqG/gps.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
      });

      // Initialize the map
      const map = L.map(mapContainerRef.current).setView([lat, lon], 13);
      mapRef.current = map;

      // Add a dark-themed tile layer from CartoDB
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 20
      }).addTo(map);

      // Create a marker cluster group
      const markers = L.markerClusterGroup();

      // Add markers for each ticket
      tickets.forEach(ticket => {
        if (ticket.location) {
          // Safely parse the location string like "~12.345, 67.890"
          const match = ticket.location.replace('~', '').match(/(-?\d+\.\d+),\s*(-?\d+\.\d+)/);
          if (match) {
            const ticketLat = parseFloat(match[1]);
            const ticketLon = parseFloat(match[2]);

            // Final validation to ensure we have numbers
            if (!isNaN(ticketLat) && !isNaN(ticketLon)) {
              const marker = L.marker([ticketLat, ticketLon], { icon: customIcon });
              marker.bindPopup(`
                <div class="font-bold">${ticket.title}</div>
                <div class="text-sm">Category: ${ticket.category}</div>
                <a href="/dashboard/issues/${ticket.$id}" class="text-primary hover:underline">View Details</a>
              `);
              markers.addLayer(marker);
            } else {
              console.warn("Skipping marker with invalid parsed coords for ticket:", ticket.$id);
            }
          } else {
            console.warn("Skipping marker due to invalid location format for ticket:", ticket.$id, ticket.location);
          }
        }
      });

      map.addLayer(markers);

      // Auto-fit map to show all markers if there are any
      if (markers.getLayers().length > 0) {
        const bounds = markers.getBounds();
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
      }

      // Cleanup on component unmount
      return () => {
        if (mapRef.current) {
          mapRef.current.remove();
          mapRef.current = null;
        }
      };
    }
  }, [lat, lon, tickets]); // Rerun effect if coordinates or tickets change

  // Use a div with a ref for the map container
  return (
    <div
      ref={mapContainerRef}
      style={{ height: '500px', width: '100%' }}
      className="relative z-10"
    />
  );
};

export default Map;

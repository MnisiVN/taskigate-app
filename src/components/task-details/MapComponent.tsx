import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Info } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface MapComponentProps {
  location: string;
  center: [number, number];
  onGeocodedAddress?: (address: string) => void;
  onCoordinates?: (coords: [number, number]) => void;
}

export const MapComponent = ({ location, center, onGeocodedAddress, onCoordinates }: MapComponentProps) => {
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [coordinates, setCoordinates] = useState<[number, number]>(center);
  const markerRef = useRef<L.Marker | null>(null);

  // Geocode location to get precise coordinates
  useEffect(() => {
    const geocodeLocation = async () => {
      try {
        // Use Nominatim (OpenStreetMap) geocoding service
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(location)}&limit=1`
        );
        const data = await response.json();
        
        if (data && data.length > 0) {
          const lat = parseFloat(data[0].lat);
          const lon = parseFloat(data[0].lon);
          setCoordinates([lat, lon]);
          
          // Pass the geocoded display name to parent
          if (onGeocodedAddress && data[0].display_name) {
            onGeocodedAddress(data[0].display_name);
          }
          
          // Pass coordinates to parent
          if (onCoordinates) {
            onCoordinates([lat, lon]);
          }
          
          // Update map view if map is already initialized
          if (mapRef.current) {
            mapRef.current.setView([lat, lon], 13);
            
            // Update marker position
            if (markerRef.current) {
              markerRef.current.setLatLng([lat, lon]);
            }
          }
        }
      } catch (error) {
        console.error('Geocoding error:', error);
        // Fall back to default center if geocoding fails
      }
    };

    geocodeLocation();
  }, [location]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    // Initialize map with interactions disabled
    mapRef.current = L.map(containerRef.current, {
      dragging: false,
      touchZoom: false,
      doubleClickZoom: false,
      scrollWheelZoom: false,
      boxZoom: false,
      keyboard: false,
      zoomControl: false
    }).setView(coordinates, 13);

    // Add CartoDB Positron tile layer for clean, light appearance
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: ''
    }).addTo(mapRef.current);
    
    // Remove default attribution control
    mapRef.current.attributionControl?.remove();

    // Add marker
    const customIcon = L.icon({
      iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
      iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41]
    });

    markerRef.current = L.marker(coordinates, { icon: customIcon })
      .addTo(mapRef.current)
      .bindPopup(location);

    // Cleanup
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      if (markerRef.current) {
        markerRef.current = null;
      }
    };
  }, [coordinates, location]);

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full rounded-t-xl border border-border border-b-0 z-0" />
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <button className="absolute bottom-2 right-2 bg-background/80 backdrop-blur-sm p-1.5 rounded-full shadow-sm hover:bg-background transition-colors">
              <Info className="w-3.5 h-3.5 text-muted-foreground" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="left">
            <p className="text-xs">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline">OpenStreetMap</a> contributors, © <a href="https://carto.com/attributions" target="_blank" rel="noopener noreferrer" className="underline">CARTO</a></p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
};

import { Button } from "@/components/ui/button";
import { Navigation } from "lucide-react";
import { MapComponent } from "./MapComponent";
import { useState, useEffect } from "react";

interface TaskLocationCardProps {
  location: string;
  mapUrl?: string;
  onDistanceChange?: (distance: number | null) => void;
}

export const TaskLocationCard = ({ location, mapUrl, onDistanceChange }: TaskLocationCardProps) => {
  const [geocodedAddress, setGeocodedAddress] = useState<string>("");
  const [taskCoordinates, setTaskCoordinates] = useState<[number, number] | null>(null);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  
  // Calculate distance using Haversine formula
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Get user's current location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation([position.coords.latitude, position.coords.longitude]);
        },
        (error) => {
          console.log('Geolocation error:', error);
        }
      );
    }
  }, []);

  // Calculate distance when both locations are available
  useEffect(() => {
    if (userLocation && taskCoordinates) {
      const dist = calculateDistance(
        userLocation[0],
        userLocation[1],
        taskCoordinates[0],
        taskCoordinates[1]
      );
      onDistanceChange?.(dist);
    }
  }, [userLocation, taskCoordinates, onDistanceChange]);
  
  if (!location || location === 'Not specified') return null;

  // Default center for South Africa (Pretoria area)
  const defaultCenter: [number, number] = [-25.7479, 28.2293];
  const mapCenter = defaultCenter;

  const handleOpenInMaps = () => {
    // Open in Google Maps
    const encodedLocation = encodeURIComponent(location);
    window.open(`https://www.google.com/maps/search/?api=1&query=${encodedLocation}`, '_blank');
  };

  return (
    <div className="space-y-4">
      {/* Location info and button */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-foreground font-medium">{location}</p>
          <p className="text-xs text-muted-foreground mt-1">
            Exact address shared after booking
          </p>
        </div>
        
        <Button
          variant="outline"
          size="sm"
          className="gap-2 shrink-0 rounded-full"
          onClick={handleOpenInMaps}
        >
          <Navigation className="w-4 h-4" />
          Open in Maps
        </Button>
      </div>

      {/* Map Preview */}
      <div className="relative rounded-xl overflow-hidden">
        <div className="h-48">
          <MapComponent 
            location={location} 
            center={mapCenter} 
            onGeocodedAddress={setGeocodedAddress}
            onCoordinates={setTaskCoordinates}
          />
        </div>
        
        {geocodedAddress && (
          <div className="text-xs text-muted-foreground bg-background/90 backdrop-blur-sm px-3 py-2 border-t border-border">
            <span className="font-medium">Geocoded location: </span>
            {geocodedAddress}
          </div>
        )}
      </div>
    </div>
  );
};

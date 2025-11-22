import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Navigation } from "lucide-react";
import { MapComponent } from "./MapComponent";
import { useState } from "react";

interface TaskLocationCardProps {
  location: string;
  mapUrl?: string;
}

export const TaskLocationCard = ({ location, mapUrl }: TaskLocationCardProps) => {
  const [geocodedAddress, setGeocodedAddress] = useState<string>("");
  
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
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">Location</CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-4 pt-3 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-foreground font-medium">{location}</p>
            <p className="text-xs text-muted-foreground mt-1">
              Exact address shared after booking
            </p>
          </div>
          
          <Button
            variant="secondary"
            size="sm"
            className="gap-2 shadow-sm shrink-0"
            onClick={handleOpenInMaps}
          >
            <Navigation className="w-4 h-4" />
            Open in Maps
          </Button>
        </div>

        {/* Map Preview */}
        <div className="space-y-2">
          <div className="relative rounded-lg overflow-hidden h-48">
            <MapComponent 
              location={location} 
              center={mapCenter} 
              onGeocodedAddress={setGeocodedAddress}
            />
          </div>
          
          {geocodedAddress && (
            <div className="text-xs text-muted-foreground bg-muted/30 rounded-md px-3 py-2">
              <span className="font-medium">Geocoded location: </span>
              {geocodedAddress}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

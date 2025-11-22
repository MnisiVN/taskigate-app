import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Navigation } from "lucide-react";

interface TaskLocationCardProps {
  location: string;
  mapUrl?: string;
}

export const TaskLocationCard = ({ location, mapUrl }: TaskLocationCardProps) => {
  if (!location || location === 'Not specified') return null;

  const handleOpenInMaps = () => {
    // Open in Google Maps
    const encodedLocation = encodeURIComponent(location);
    window.open(`https://www.google.com/maps/search/?api=1&query=${encodedLocation}`, '_blank');
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">Location</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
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
        <div className="relative rounded-lg overflow-hidden bg-muted h-32">
          {mapUrl ? (
            <img 
              src={mapUrl} 
              alt="Location map" 
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <div className="text-center text-muted-foreground">
                <Navigation className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-xs">Map preview unavailable</p>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

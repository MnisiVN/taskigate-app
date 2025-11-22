import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Navigation } from "lucide-react";
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { useEffect } from 'react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default marker icon in react-leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface TaskLocationCardProps {
  location: string;
  mapUrl?: string;
}

export const TaskLocationCard = ({ location, mapUrl }: TaskLocationCardProps) => {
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
        <div className="relative rounded-lg overflow-hidden h-48 z-0">
          <MapContainer
            center={mapCenter}
            zoom={13}
            scrollWheelZoom={false}
            className="h-full w-full"
            zoomControl={true}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Marker position={mapCenter}>
              <Popup>{location}</Popup>
            </Marker>
          </MapContainer>
        </div>
      </CardContent>
    </Card>
  );
};

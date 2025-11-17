import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import { LocationAutocomplete } from "@/components/LocationAutocomplete";
import { ChevronDown, MapPin } from "lucide-react";

interface LocationFilterProps {
  value: {
    suburb: string;
    locationType: "in-person" | "remote" | "all";
    distance: number;
    center?: { lat: number; lng: number } | null;
  };
  onChange: (value: {
    suburb: string;
    locationType: "in-person" | "remote" | "all";
    distance: number;
    center?: { lat: number; lng: number } | null;
  }) => void;
  className?: string;
}

export const LocationFilterPopover = ({
  value,
  onChange,
  className,
}: LocationFilterProps) => {
  const [open, setOpen] = useState(false);
  const [tempSuburb, setTempSuburb] = useState(value.suburb);
  const [tempLocationType, setTempLocationType] = useState(value.locationType);
  const [tempDistance, setTempDistance] = useState(value.distance);
  const [tempCenter, setTempCenter] = useState<{ lat: number; lng: number } | null>(value.center ?? null);

useEffect(() => {
  setTempSuburb(value.suburb);
  setTempLocationType(value.locationType);
  setTempDistance(value.distance);
  setTempCenter(value.center ?? null);
}, [value]);

  const handleCancel = () => {
    setTempSuburb(value.suburb);
    setTempLocationType(value.locationType);
    setTempDistance(value.distance);
    setTempCenter(value.center ?? null);
    setOpen(false);
  };

  const handleApply = () => {
    onChange({
      suburb: tempSuburb,
      locationType: tempLocationType,
      distance: tempDistance,
      center: tempCenter,
    });
    setOpen(false);
  };

  const getDistanceLabel = (km: number) => {
    if (km >= 100) return "100km+";
    return `${km}km`;
  };

  const getDisplayText = () => {
    if (value.locationType === "remote") return "Remotely";
    if (value.locationType === "all" && !value.suburb) return "All locations";
    
    const distanceText = getDistanceLabel(value.distance);
    const suburbText = value.suburb || "All suburbs";
    return `${distanceText} ${suburbText}`;
  };

  const contentView = (
    <div className="flex flex-col h-full">
      {/* TO BE DONE Section */}
      <div className="p-4 border-b">
        <label className="text-xs font-semibold text-muted-foreground uppercase mb-3 block">
          To be done
        </label>
        <div className="flex gap-2">
          <Button
            variant={tempLocationType === "in-person" ? "default" : "outline"}
            onClick={() => setTempLocationType("in-person")}
            className="flex-1"
          >
            In-person
          </Button>
          <Button
            variant={tempLocationType === "remote" ? "default" : "outline"}
            onClick={() => setTempLocationType("remote")}
            className="flex-1"
          >
            Remotely
          </Button>
          <Button
            variant={tempLocationType === "all" ? "default" : "outline"}
            onClick={() => setTempLocationType("all")}
            className="flex-1"
          >
            All
          </Button>
        </div>
      </div>

      {/* SUBURB Section - only show for in-person and all */}
      {tempLocationType !== "remote" && (
        <div className="p-4 border-b">
          <label className="text-xs font-semibold text-muted-foreground uppercase mb-3 block">
            Suburb
          </label>
          <LocationAutocomplete
            value={tempSuburb}
            onChange={setTempSuburb}
            onSelect={(sel) => {
              setTempSuburb(sel.display_name);
              setTempCenter({ lat: sel.lat, lng: sel.lng });
            }}
            placeholder="Enter suburb or city..."
          />
        </div>
      )}

      {/* DISTANCE Section - only show for in-person and all */}
      {tempLocationType !== "remote" && (
        <div className="p-4 border-b">
          <div className="flex items-center justify-between mb-3">
            <label className="text-xs font-semibold text-muted-foreground uppercase">
              Distance
            </label>
            <span className="text-sm font-medium">{getDistanceLabel(tempDistance)}</span>
          </div>
          <Slider
            value={[tempDistance]}
            onValueChange={(values) => setTempDistance(values[0])}
            min={5}
            max={100}
            step={5}
            className="w-full"
          />
        </div>
      )}

      {/* Footer Buttons */}
      <div className="p-4 flex items-center justify-between gap-3">
        <Button variant="ghost" onClick={handleCancel} className="text-primary">
          Cancel
        </Button>
        <Button onClick={handleApply} className="px-8">
          Apply
        </Button>
      </div>
    </div>
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" className={className} role="combobox" aria-expanded={open}>
          <MapPin className="h-4 w-4 mr-2" />
          <span className="truncate">{getDisplayText()}</span>
          <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[calc(100vw-2rem)] sm:w-[420px] max-w-[420px] p-0 z-[120]" align="start">
        {contentView}
      </PopoverContent>
    </Popover>
  );
};

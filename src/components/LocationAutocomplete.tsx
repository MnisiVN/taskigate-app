import { useState, useEffect, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { MapPin, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LocationSuggestion {
  place_id: string;
  display_name: string;
  lat: string;
  lon: string;
}

interface LocationAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  onSelect?: (selection: { display_name: string; lat: number; lng: number }) => void;
  placeholder?: string;
  className?: string;
  id?: string;
}

const geocodeCache = new Map<string, LocationSuggestion[]>();

export const LocationAutocomplete = ({ 
  value, 
  onChange, 
  onSelect,
  placeholder = "Search for a city or suburb...",
  className,
  id
}: LocationAutocompleteProps) => {
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const debounceTimer = useRef<NodeJS.Timeout>();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchSuggestions = async (query: string) => {
    if (query.length < 2) {
      setSuggestions([]);
      return;
    }

    // Check cache
    if (geocodeCache.has(query)) {
      setSuggestions(geocodeCache.get(query)!);
      setIsLoading(false);
      return;
    }

    try {
      const searchQuery = query.includes('South Africa') ? query : `${query}, South Africa`;
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?` +
        `format=json&` +
        `q=${encodeURIComponent(searchQuery)}&` +
        `limit=5&` +
        `addressdetails=1&` +
        `countrycodes=za`,
        {
          headers: {
            'User-Agent': 'TaskableApp/1.0'
          }
        }
      );
      
      const data = await response.json();
      
      // Filter and format results to show cities/suburbs
      const filtered = data.map((item: any) => ({
        place_id: item.place_id,
        display_name: formatDisplayName(item),
        lat: item.lat,
        lon: item.lon,
      }));

      geocodeCache.set(query, filtered);
      setSuggestions(filtered);
    } catch (error) {
      console.error('Error fetching location suggestions:', error);
      setSuggestions([]);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDisplayName = (item: any) => {
    // Extract city/suburb and province for cleaner display
    const address = item.address;
    const parts = [];
    
    if (address.suburb) parts.push(address.suburb);
    else if (address.city) parts.push(address.city);
    else if (address.town) parts.push(address.town);
    else if (address.village) parts.push(address.village);
    
    if (address.state && !parts.join('').includes(address.state)) {
      parts.push(address.state);
    }
    
    return parts.length > 0 ? parts.join(', ') : item.display_name.split(',').slice(0, 2).join(',');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    onChange(newValue);
    setShowSuggestions(true);

    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    setIsLoading(true);
    debounceTimer.current = setTimeout(() => {
      fetchSuggestions(newValue);
    }, 300);
  };

const handleSuggestionClick = (suggestion: LocationSuggestion) => {
  onChange(suggestion.display_name);
  // Also provide coordinates to parent if requested
  // Note: suggestion.lon is longitude
  (onSelect as any)?.({
    display_name: suggestion.display_name,
    lat: parseFloat(suggestion.lat),
    lng: parseFloat(suggestion.lon),
  });
  setShowSuggestions(false);
  setSuggestions([]);
};

  return (
    <div ref={wrapperRef} className="relative">
      <div className="relative">
        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10" />
        <Input
          id={id}
          type="text"
          value={value}
          onChange={handleInputChange}
          onFocus={() => setShowSuggestions(true)}
          placeholder={placeholder}
          className={cn("pl-9 touch-manipulation", className)}
          autoComplete="off"
          onTouchStart={(e) => e.stopPropagation()}
        />
        {isLoading && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
        )}
      </div>

      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-popover border border-border rounded-md shadow-lg max-h-60 overflow-auto">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion.place_id}
              type="button"
              onClick={() => handleSuggestionClick(suggestion)}
              className="w-full text-left px-4 py-2.5 hover:bg-accent text-sm transition-colors flex items-center gap-2 border-b border-border last:border-0"
            >
              <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span className="truncate">{suggestion.display_name}</span>
            </button>
          ))}
        </div>
      )}

      {showSuggestions && !isLoading && value.length >= 2 && suggestions.length === 0 && (
        <div className="absolute z-50 w-full mt-1 bg-popover border border-border rounded-md shadow-lg p-3">
          <p className="text-sm text-muted-foreground">No locations found</p>
        </div>
      )}
    </div>
  );
};

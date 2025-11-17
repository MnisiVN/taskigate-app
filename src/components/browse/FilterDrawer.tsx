import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { LocationFilterPopover } from "@/components/browse/LocationFilterPopover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SubcategoryMultiSelect } from "@/components/browse/SubcategoryMultiSelect";
import { Switch } from "@/components/ui/switch";
import { SlidersHorizontal, Star, Clock, Calendar, Target, DollarSign, Check } from "lucide-react";

interface FilterDrawerProps {
  selectedCategories: string[];
  setSelectedCategories: (value: string[]) => void;
  locationFilter: {
    suburb: string;
    locationType: "in-person" | "remote" | "all";
    distance: number;
    center?: { lat: number; lng: number } | null;
  };
  setLocationFilter: (value: {
    suburb: string;
    locationType: "in-person" | "remote" | "all";
    distance: number;
    center?: { lat: number; lng: number } | null;
  }) => void;
  otherFilters: {
    availableOnly: boolean;
    noOffersOnly: boolean;
  };
  setOtherFilters: (value: { availableOnly: boolean; noOffersOnly: boolean }) => void;
  priceFilter: string;
  setPriceFilter: (value: string) => void;
  sortBy: string;
  setSortBy: (value: string) => void;
  subcategories: any[];
}

export const FilterDrawer = ({
  selectedCategories,
  setSelectedCategories,
  locationFilter,
  setLocationFilter,
  otherFilters,
  setOtherFilters,
  priceFilter,
  setPriceFilter,
  sortBy,
  setSortBy,
  subcategories,
}: FilterDrawerProps) => {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="icon">
          <SlidersHorizontal className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="h-screen max-h-screen z-[100] flex flex-col p-0">
        <SheetHeader className="flex-shrink-0 p-6 pb-4">
          <SheetTitle className="text-xl">Filters</SheetTitle>
        </SheetHeader>
        <div className="space-y-4 overflow-y-auto flex-1 px-6 pb-6">
          {/* Category */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Category</label>
            <SubcategoryMultiSelect
              subcategories={subcategories}
              selectedSubcategories={selectedCategories}
              onApply={setSelectedCategories}
              className="w-full"
            />
          </div>

          {/* Location */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Location</label>
            <LocationFilterPopover
              value={locationFilter}
              onChange={setLocationFilter}
              className="w-full"
            />
          </div>

          {/* Other Filters */}
          <div className="space-y-3">
            <label className="text-sm font-medium">Other Filters</label>
            
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="font-medium text-sm">Available tasks only</div>
                <div className="text-xs text-muted-foreground">Hide tasks that are already assigned</div>
              </div>
              <Switch
                checked={otherFilters.availableOnly}
                onCheckedChange={(checked) => setOtherFilters({ ...otherFilters, availableOnly: checked })}
              />
            </div>

            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="font-medium text-sm">Tasks with no bids only</div>
                <div className="text-xs text-muted-foreground">Hide tasks that have bids</div>
              </div>
              <Switch
                checked={otherFilters.noOffersOnly}
                onCheckedChange={(checked) => setOtherFilters({ ...otherFilters, noOffersOnly: checked })}
              />
            </div>
          </div>

          {/* Price Filter */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Price Range</label>
            <Select value={priceFilter} onValueChange={setPriceFilter}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Any price" />
              </SelectTrigger>
              <SelectContent className="z-[110]">
                <SelectItem value="any">Any price</SelectItem>
                <SelectItem value="0-500">R0 - R500</SelectItem>
                <SelectItem value="500-1000">R500 - R1,000</SelectItem>
                <SelectItem value="1000-5000">R1,000 - R5,000</SelectItem>
                <SelectItem value="5000+">R5,000+</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Sort */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Sort By</label>
            <div className="space-y-1">
              <Button
                variant={sortBy === "recommended" ? "secondary" : "ghost"}
                className="w-full justify-between gap-3"
                onClick={() => setSortBy("recommended")}
              >
                <div className="flex items-center gap-3">
                  <Star className="h-4 w-4" />
                  Recommended
                </div>
                {sortBy === "recommended" && <Check className="h-4 w-4" />}
              </Button>
              <Button
                variant={sortBy === "recent" ? "secondary" : "ghost"}
                className="w-full justify-between gap-3"
                onClick={() => setSortBy("recent")}
              >
                <div className="flex items-center gap-3">
                  <Clock className="h-4 w-4" />
                  Most recently posted
                </div>
                {sortBy === "recent" && <Check className="h-4 w-4" />}
              </Button>
              <Button
                variant={sortBy === "due-soon" ? "secondary" : "ghost"}
                className="w-full justify-between gap-3"
                onClick={() => setSortBy("due-soon")}
              >
                <div className="flex items-center gap-3">
                  <Calendar className="h-4 w-4" />
                  Due soon
                </div>
                {sortBy === "due-soon" && <Check className="h-4 w-4" />}
              </Button>
              <Button
                variant={sortBy === "closest" ? "secondary" : "ghost"}
                className="w-full justify-between gap-3"
                onClick={() => setSortBy("closest")}
              >
                <div className="flex items-center gap-3">
                  <Target className="h-4 w-4" />
                  Closest to me
                </div>
                {sortBy === "closest" && <Check className="h-4 w-4" />}
              </Button>
              <Button
                variant={sortBy === "lowest-price" ? "secondary" : "ghost"}
                className="w-full justify-between gap-3"
                onClick={() => setSortBy("lowest-price")}
              >
                <div className="flex items-center gap-3">
                  <DollarSign className="h-4 w-4" />
                  Lowest price
                </div>
                {sortBy === "lowest-price" && <Check className="h-4 w-4" />}
              </Button>
              <Button
                variant={sortBy === "highest-price" ? "secondary" : "ghost"}
                className="w-full justify-between gap-3"
                onClick={() => setSortBy("highest-price")}
              >
                <div className="flex items-center gap-3">
                  <DollarSign className="h-4 w-4" />
                  Highest price
                </div>
                {sortBy === "highest-price" && <Check className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

import { useState, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ResponsiveShell } from "@/components/layout/ResponsiveShell";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useTaskersByLocation } from "@/hooks/useTaskersByLocation";
import { usePresence } from "@/hooks/usePresence";
import { useAuth } from "@/contexts/AuthContext";
import { formatName } from "@/lib/utils";
import { 
  Search, 
  Star, 
  MapPin, 
  ShieldCheck, 
  ArrowLeft,
  Users,
  Briefcase,
  Circle,
  Clock
} from "lucide-react";

const BrowseTaskers = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { onlineUsers } = usePresence();
  const { profile } = useAuth();
  
  // Get initial location from route state or user profile
  const initialLocation = (location.state as any)?.location || profile?.location || "";
  const [searchQuery, setSearchQuery] = useState(initialLocation);
  const [activeLocation, setActiveLocation] = useState(initialLocation);

  const { data: taskers, isLoading } = useTaskersByLocation(activeLocation);

  const handleSearch = () => {
    setActiveLocation(searchQuery);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  const filteredTaskers = useMemo(() => {
    if (!taskers) return [];
    // Sort by: online first, then available now, then by rating
    return [...taskers].sort((a, b) => {
      const aOnline = onlineUsers.has(a.user_id) ? 1 : 0;
      const bOnline = onlineUsers.has(b.user_id) ? 1 : 0;
      if (aOnline !== bOnline) return bOnline - aOnline;
      
      const aAvailable = a.isAvailableNow ? 1 : 0;
      const bAvailable = b.isAvailableNow ? 1 : 0;
      if (aAvailable !== bAvailable) return bAvailable - aAvailable;
      
      const ratingDiff = (b.rating || 0) - (a.rating || 0);
      if (ratingDiff !== 0) return ratingDiff;
      return (b.total_reviews || 0) - (a.total_reviews || 0);
    });
  }, [taskers, onlineUsers]);

  return (
    <ResponsiveShell>
      <div className="min-h-screen bg-background">
        {/* Header */}
        <div className="sticky top-0 z-40 bg-card border-b border-border">
          <div className="flex items-center gap-3 p-4">
            <Button
              variant="outline"
              size="icon"
              onClick={() => navigate(-1)}
              className="h-10 w-10 border-border bg-muted/20 text-foreground hover:bg-muted/40"
            >
              <ArrowLeft className="h-6 w-6" />
            </Button>
            <div className="flex-1">
              <h1 className="text-lg font-bold">Find Taskers</h1>
              <p className="text-xs text-muted-foreground">
                Verified professionals in your area
              </p>
            </div>
          </div>

          {/* Search Bar */}
          <div className="px-4 pb-4">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by city, suburb, or province..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={handleKeyPress}
                  className="pl-9 bg-background"
                />
              </div>
              <Button onClick={handleSearch} className="shrink-0">
                Search
              </Button>
            </div>
            {activeLocation && (
              <p className="text-xs text-muted-foreground mt-2">
                Showing taskers serving <span className="font-medium text-foreground">{activeLocation}</span>
              </p>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="p-4 space-y-3">
          {isLoading ? (
            // Loading skeletons
            Array.from({ length: 5 }).map((_, i) => (
              <Card key={i} className="p-4">
                <div className="flex gap-3">
                  <Skeleton className="h-14 w-14 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-3 w-48" />
                  </div>
                </div>
              </Card>
            ))
          ) : filteredTaskers.length === 0 ? (
            // Empty state
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <Users className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="font-semibold text-lg mb-1">No Taskers Found</h3>
              <p className="text-muted-foreground text-sm max-w-xs">
                {activeLocation
                  ? `We couldn't find any taskers serving ${activeLocation}. Try a different location.`
                  : "Enter a location to find taskers in your area."}
              </p>
            </div>
          ) : (
            // Tasker list
            <>
              <p className="text-sm text-muted-foreground">
                {filteredTaskers.length} tasker{filteredTaskers.length !== 1 ? "s" : ""} found
              </p>
              {filteredTaskers.map((tasker) => {
                const isOnline = onlineUsers.has(tasker.user_id);
                
                return (
                <Card
                  key={tasker.user_id}
                  className="p-4 cursor-pointer hover:shadow-md transition-shadow active:scale-[0.99]"
                  onClick={() => navigate(`/taskers/${tasker.user_id}`)}
                >
                  <div className="flex gap-3">
                    <div className="relative">
                      <Avatar className="h-14 w-14 border-2 border-primary/20">
                        <AvatarImage src={tasker.avatar_url || undefined} />
                        <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                          {tasker.first_name?.[0] || "T"}
                          {tasker.last_name?.[0] || ""}
                        </AvatarFallback>
                      </Avatar>
                      {/* Online indicator */}
                      <div 
                        className={`absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full border-2 border-card flex items-center justify-center ${
                          isOnline ? "bg-green-500" : "bg-muted"
                        }`}
                      >
                        <Circle className={`h-2 w-2 ${isOnline ? "fill-white text-white" : "fill-muted-foreground/50 text-muted-foreground/50"}`} />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold truncate">
                          {formatName(tasker.first_name, tasker.last_name)}
                        </h3>
                        {isOnline && (
                          <Badge className="gap-1 text-[9px] px-1.5 py-0 bg-green-500 text-white border-green-600">
                            Online
                          </Badge>
                        )}
                        {tasker.kyc_status === "verified" && (
                          <Badge variant="secondary" className="gap-1 text-[10px] px-1.5 py-0 bg-green-500/10 text-green-600 border-green-500/30">
                            <ShieldCheck className="h-2.5 w-2.5" />
                            Verified
                          </Badge>
                        )}
                      </div>
                      
                      {/* Rating */}
                      <div className="flex items-center gap-2 mt-0.5">
                        <div className="flex items-center gap-1">
                          <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                          <span className="text-sm font-medium">
                            {tasker.rating?.toFixed(1) || "New"}
                          </span>
                        </div>
                        {tasker.total_reviews && tasker.total_reviews > 0 && (
                          <span className="text-xs text-muted-foreground">
                            ({tasker.total_reviews} review{tasker.total_reviews !== 1 ? "s" : ""})
                          </span>
                        )}
                      </div>

                      {/* Availability Status */}
                      <div className="flex items-center gap-1.5 mt-1">
                        {tasker.isAvailableNow ? (
                          <Badge className="gap-1 text-[9px] px-1.5 py-0 bg-primary/10 text-primary border-primary/30">
                            <Clock className="h-2.5 w-2.5" />
                            Available Now
                          </Badge>
                        ) : tasker.nextAvailable ? (
                          <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Next: {tasker.nextAvailable}
                          </span>
                        ) : (
                          <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            No availability set
                          </span>
                        )}
                      </div>

                      {/* Location */}
                      {tasker.location && (
                        <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                          <MapPin className="h-3 w-3" />
                          <span className="truncate">{tasker.location}</span>
                        </div>
                      )}

                      {/* Services */}
                      {tasker.service_areas.length > 0 && (
                        <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                          <Briefcase className="h-3 w-3 text-muted-foreground shrink-0" />
                          <div className="flex gap-1 flex-wrap">
                            {tasker.service_areas.slice(0, 3).map((area, idx) => (
                              <Badge
                                key={idx}
                                variant="outline"
                                className="text-[9px] px-1.5 py-0"
                              >
                                {area.subcategory_name}
                              </Badge>
                            ))}
                            {tasker.service_areas.length > 3 && (
                              <Badge
                                variant="outline"
                                className="text-[9px] px-1.5 py-0"
                              >
                                +{tasker.service_areas.length - 3} more
                              </Badge>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Bio preview */}
                      {tasker.bio && (
                        <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
                          {tasker.bio}
                        </p>
                      )}
                    </div>
                  </div>
                </Card>
              )})}
            </>
          )}
        </div>
      </div>
    </ResponsiveShell>
  );
};

export default BrowseTaskers;

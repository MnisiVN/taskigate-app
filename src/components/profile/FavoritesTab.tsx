import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Star, MapPin, Award, Heart } from "lucide-react";

export const FavoritesTab = () => {
  // Placeholder data - in real implementation, fetch from database
  const favorites = [
    {
      id: "1",
      name: "John Smith",
      type: "tasker",
      rating: 4.9,
      totalReviews: 127,
      location: "Cape Town",
      specialty: "Plumbing",
      avatar: "",
    },
    {
      id: "2",
      name: "Sarah Johnson",
      type: "tasker",
      rating: 4.8,
      totalReviews: 95,
      location: "Johannesburg",
      specialty: "Electrical",
      avatar: "",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Favorites</h2>
        <p className="text-muted-foreground">
          Quick access to your favorite taskers and clients for future projects.
        </p>
      </div>

      {favorites.length === 0 ? (
        <Card className="p-12 text-center">
          <Heart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No Favorites Yet</h3>
          <p className="text-muted-foreground">
            Start adding your favorite taskers to quickly find them later.
          </p>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {favorites.map((favorite) => (
            <Card key={favorite.id} className="p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-start gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarImage src={favorite.avatar} />
                  <AvatarFallback>
                    {favorite.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </AvatarFallback>
                </Avatar>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h3 className="font-semibold text-lg">{favorite.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {favorite.specialty}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-500 hover:text-red-600"
                    >
                      <Heart className="h-5 w-5 fill-current" />
                    </Button>
                  </div>

                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-sm">
                      <Star className="h-4 w-4 text-yellow-500 fill-current" />
                      <span className="font-medium">{favorite.rating}</span>
                      <span className="text-muted-foreground">
                        ({favorite.totalReviews} reviews)
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <MapPin className="h-4 w-4" />
                      <span>{favorite.location}</span>
                    </div>
                  </div>

                  <Button variant="outline" className="w-full" size="sm">
                    View Profile
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Card className="p-6 bg-gradient-to-br from-muted/30 to-muted/10 border-border/50">
        <div className="flex items-start gap-3">
          <Award className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold mb-2">Pro Tip</h3>
            <p className="text-sm text-muted-foreground">
              Add taskers to your favorites after successful projects to easily find and
              rehire them for future tasks. Your favorites list helps you build a trusted
              network of professionals.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
};

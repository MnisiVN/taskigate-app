import { TopNav } from "@/components/TopNav";
import { BottomNav } from "@/components/BottomNav";
import { TaskCard } from "@/components/TaskCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SlidersHorizontal, MapPin } from "lucide-react";

const allTasks = [
  {
    title: "Fix leaking shower",
    description: "Shower head and pipe need repair",
    budget: "R300-R450",
    distance: "1.8 km",
    category: "Plumbing",
    urgency: "urgent" as const,
    clientRating: 4.8,
    image: "https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?w=300&h=300&fit=crop",
    status: "Open",
    postedAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
  },
  {
    title: "Paint bedroom walls",
    description: "Two bedroom walls need fresh paint",
    budget: "R600-R900",
    distance: "3.2 km",
    category: "Painting",
    clientRating: 4.6,
    image: "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=300&h=300&fit=crop",
    status: "Open",
    postedAt: new Date(Date.now() - 5 * 60 * 60 * 1000), // 5 hours ago
  },
  {
    title: "Air conditioner service",
    description: "Annual maintenance and gas refill",
    budget: "R400-R600",
    distance: "5.5 km",
    category: "HVAC",
    clientRating: 4.9,
    image: "https://images.unsplash.com/photo-1604351324948-915a787e0c8e?w=300&h=300&fit=crop",
    status: "In Progress",
    postedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
  },
  {
    title: "Move furniture",
    description: "Help moving furniture to new apartment",
    budget: "R500-R700",
    distance: "2.1 km",
    category: "Moving",
    urgency: "urgent" as const,
    clientRating: 4.7,
    image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=300&h=300&fit=crop",
    status: "Open",
    postedAt: new Date(Date.now() - 30 * 60 * 1000), // 30 minutes ago
  },
  {
    title: "TV wall mounting",
    description: "Mount 55 inch TV on living room wall",
    budget: "R250-R400",
    distance: "4.3 km",
    category: "Handyman",
    clientRating: 4.8,
    image: "https://images.unsplash.com/photo-1593784991095-a205069470b6?w=300&h=300&fit=crop",
    status: "Open",
    postedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
  },
];

export default function Explore() {
  return (
    <div className="min-h-screen pb-24">
      <TopNav userName="User" leftIcon={MapPin} rightIcon={SlidersHorizontal} />

      <main className="max-w-lg mx-auto px-4 py-4 space-y-4">
        {/* Header */}
        <div className="animate-fade-in">
          <h1 className="text-xl font-bold text-foreground mb-1">
            Explore Tasks
          </h1>
          <p className="text-xs text-muted-foreground">
            Browse available tasks near you
          </p>
        </div>

        {/* Category Pills */}
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide snap-x snap-mandatory">
          <Badge
            variant="default"
            className="rounded-full px-3 py-1 cursor-pointer whitespace-nowrap text-[10px] snap-start"
          >
            All Tasks
          </Badge>
          <Badge
            variant="outline"
            className="rounded-full px-3 py-1 cursor-pointer whitespace-nowrap text-[10px] snap-start hover:bg-muted/50"
          >
            Urgent
          </Badge>
          <Badge
            variant="outline"
            className="rounded-full px-3 py-1 cursor-pointer whitespace-nowrap text-[10px] snap-start hover:bg-muted/50"
          >
            Plumbing
          </Badge>
          <Badge
            variant="outline"
            className="rounded-full px-3 py-1 cursor-pointer whitespace-nowrap text-[10px] snap-start hover:bg-muted/50"
          >
            Electrical
          </Badge>
          <Badge
            variant="outline"
            className="rounded-full px-3 py-1 cursor-pointer whitespace-nowrap text-[10px] snap-start hover:bg-muted/50"
          >
            Handyman
          </Badge>
          <Badge
            variant="outline"
            className="rounded-full px-3 py-1 cursor-pointer whitespace-nowrap text-[10px] snap-start hover:bg-muted/50"
          >
            Painting
          </Badge>
          <Badge
            variant="outline"
            className="rounded-full px-3 py-1 cursor-pointer whitespace-nowrap text-[10px] snap-start hover:bg-muted/50"
          >
            Gardening
          </Badge>
        </div>

        {/* Task Feed */}
        <div className="space-y-3">
          {allTasks.map((task, index) => (
            <TaskCard
              key={`${task.title}-${index}`}
              {...task}
              className="animate-fade-in"
            />
          ))}
        </div>

        {/* Load More */}
        <Button
          variant="outline"
          size="sm"
          className="w-full rounded-full text-xs"
        >
          Load More Tasks
        </Button>
        
        {/* Bottom spacing */}
        <div className="h-4"></div>
      </main>

      <BottomNav />
    </div>
  );
}

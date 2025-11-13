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
  },
  {
    title: "Paint bedroom walls",
    description: "Two bedroom walls need fresh paint",
    budget: "R600-R900",
    distance: "3.2 km",
    category: "Painting",
    clientRating: 4.6,
  },
  {
    title: "Air conditioner service",
    description: "Annual maintenance and gas refill",
    budget: "R400-R600",
    distance: "5.5 km",
    category: "HVAC",
    clientRating: 4.9,
  },
  {
    title: "Move furniture",
    description: "Help moving furniture to new apartment",
    budget: "R500-R700",
    distance: "2.1 km",
    category: "Moving",
    urgency: "urgent" as const,
    clientRating: 4.7,
  },
  {
    title: "TV wall mounting",
    description: "Mount 55 inch TV on living room wall",
    budget: "R250-R400",
    distance: "4.3 km",
    category: "Handyman",
    clientRating: 4.8,
  },
];

export default function Explore() {
  return (
    <div className="min-h-screen pb-24">
      <TopNav userName="User" />

      <main className="max-w-lg mx-auto px-4 py-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Explore Tasks
          </h1>
          <p className="text-muted-foreground">
            Browse available tasks near you
          </p>
        </div>

        {/* Filters */}
        <div className="flex gap-3 mb-6">
          <Button
            variant="outline"
            className="flex-1 rounded-full border-2"
          >
            <MapPin className="w-4 h-4 mr-2" />
            Location
          </Button>
          <Button
            variant="outline"
            className="flex-1 rounded-full border-2"
          >
            <SlidersHorizontal className="w-4 h-4 mr-2" />
            Filters
          </Button>
        </div>

        {/* Category Pills */}
        <div className="flex gap-2 overflow-x-auto pb-4 mb-6 scrollbar-hide">
          <Badge
            variant="default"
            className="rounded-full px-4 py-2 cursor-pointer whitespace-nowrap"
          >
            All Tasks
          </Badge>
          <Badge
            variant="outline"
            className="rounded-full px-4 py-2 cursor-pointer whitespace-nowrap"
          >
            Urgent
          </Badge>
          <Badge
            variant="outline"
            className="rounded-full px-4 py-2 cursor-pointer whitespace-nowrap"
          >
            Plumbing
          </Badge>
          <Badge
            variant="outline"
            className="rounded-full px-4 py-2 cursor-pointer whitespace-nowrap"
          >
            Electrical
          </Badge>
          <Badge
            variant="outline"
            className="rounded-full px-4 py-2 cursor-pointer whitespace-nowrap"
          >
            Handyman
          </Badge>
        </div>

        {/* Task Feed */}
        <div className="space-y-4">
          {allTasks.map((task, index) => (
            <TaskCard
              key={`${task.title}-${index}`}
              {...task}
              actionLabel="View Details"
              className="animate-fade-in"
            />
          ))}
        </div>

        {/* Load More */}
        <Button
          variant="outline"
          className="w-full mt-6 rounded-full border-2"
        >
          Load More
        </Button>
      </main>

      <BottomNav />
    </div>
  );
}

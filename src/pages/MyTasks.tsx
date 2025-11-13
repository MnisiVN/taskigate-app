import { TopNav } from "@/components/TopNav";
import { BottomNav } from "@/components/BottomNav";
import { TaskCard } from "@/components/TaskCard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const activeTasks = [
  {
    title: "Fix leaking kitchen tap",
    description: "Urgent repair needed",
    budget: "R250-R400",
    category: "Plumbing",
    clientRating: 4.8,
    image: "https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?w=300&h=300&fit=crop",
    status: "In Progress",
    distance: "2.1 km",
    postedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
  },
  {
    title: "Garden maintenance",
    description: "Lawn mowing and hedge trimming",
    budget: "R500-R700",
    category: "Gardening",
    clientRating: 4.6,
    image: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=300&h=300&fit=crop",
    status: "In Progress",
    distance: "3.5 km",
    postedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
  },
];

const pendingTasks = [
  {
    title: "Install ceiling fan",
    description: "Master bedroom installation",
    budget: "R400-R600",
    category: "Electrical",
    clientRating: 4.7,
    image: "https://images.unsplash.com/photo-1604351324948-915a787e0c8e?w=300&h=300&fit=crop",
    status: "Pending Payment",
    distance: "4.2 km",
    postedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
  },
  {
    title: "Paint bedroom walls",
    description: "Two bedroom walls need fresh paint",
    budget: "R600-R900",
    category: "Painting",
    clientRating: 4.9,
    image: "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=300&h=300&fit=crop",
    status: "Awaiting Approval",
    distance: "1.8 km",
    postedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
  },
];

const completedTasks = [
  {
    title: "AC repair and maintenance",
    description: "Serviced and refilled gas",
    budget: "R450",
    category: "HVAC",
    clientRating: 5.0,
    image: "https://images.unsplash.com/photo-1604351324948-915a787e0c8e?w=300&h=300&fit=crop",
    status: "Completed",
    distance: "2.8 km",
    postedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
  },
  {
    title: "Furniture assembly",
    description: "IKEA wardrobe assembled",
    budget: "R300",
    category: "Handyman",
    clientRating: 4.8,
    image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=300&h=300&fit=crop",
    status: "Completed",
    distance: "3.1 km",
    postedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
  },
  {
    title: "Car detailing service",
    description: "Full interior and exterior clean",
    budget: "R800",
    category: "Car Care",
    clientRating: 4.7,
    image: "https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?w=300&h=300&fit=crop",
    status: "Completed",
    distance: "5.2 km",
    postedAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
  },
];

export default function MyTasks() {
  return (
    <div className="min-h-screen pb-24">
      <TopNav userName="User" />

      <main className="max-w-lg mx-auto px-4 py-4 space-y-4">
        {/* Header */}
        <div className="animate-fade-in">
          <h1 className="text-xl font-bold text-foreground mb-1">
            My Tasks
          </h1>
          <p className="text-xs text-muted-foreground">
            Track and manage all your tasks
          </p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-card rounded-xl p-3 border border-border text-center">
            <div className="text-2xl font-bold text-foreground">{activeTasks.length}</div>
            <div className="text-[10px] text-muted-foreground">Active</div>
          </div>
          <div className="bg-card rounded-xl p-3 border border-border text-center">
            <div className="text-2xl font-bold text-foreground">{pendingTasks.length}</div>
            <div className="text-[10px] text-muted-foreground">Pending</div>
          </div>
          <div className="bg-card rounded-xl p-3 border border-border text-center">
            <div className="text-2xl font-bold text-foreground">{completedTasks.length}</div>
            <div className="text-[10px] text-muted-foreground">Completed</div>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="active" className="w-full">
          <TabsList className="w-full grid grid-cols-3 h-9">
            <TabsTrigger value="active" className="text-xs">
              Active
              <Badge variant="default" className="ml-1.5 rounded-full text-[9px] px-1.5 py-0">
                {activeTasks.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="pending" className="text-xs">
              Pending
              <Badge variant="secondary" className="ml-1.5 rounded-full text-[9px] px-1.5 py-0">
                {pendingTasks.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="completed" className="text-xs">
              Completed
            </TabsTrigger>
          </TabsList>

          {/* Active Tasks */}
          <TabsContent value="active" className="space-y-3 mt-4">
            {activeTasks.length > 0 ? (
              activeTasks.map((task, index) => (
                <TaskCard
                  key={`active-${index}`}
                  {...task}
                  className="animate-fade-in"
                />
              ))
            ) : (
              <div className="text-center py-12">
                <p className="text-sm text-muted-foreground">No active tasks</p>
              </div>
            )}
          </TabsContent>

          {/* Pending Tasks */}
          <TabsContent value="pending" className="space-y-3 mt-4">
            {pendingTasks.length > 0 ? (
              pendingTasks.map((task, index) => (
                <TaskCard
                  key={`pending-${index}`}
                  {...task}
                  className="animate-fade-in"
                />
              ))
            ) : (
              <div className="text-center py-12">
                <p className="text-sm text-muted-foreground">No pending tasks</p>
              </div>
            )}
          </TabsContent>

          {/* Completed Tasks */}
          <TabsContent value="completed" className="space-y-3 mt-4">
            {completedTasks.length > 0 ? (
              completedTasks.map((task, index) => (
                <TaskCard
                  key={`completed-${index}`}
                  {...task}
                  className="animate-fade-in"
                />
              ))
            ) : (
              <div className="text-center py-12">
                <p className="text-sm text-muted-foreground">No completed tasks</p>
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Quick Actions */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-foreground">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" className="rounded-full text-xs h-9">
              Post New Task
            </Button>
            <Button variant="outline" size="sm" className="rounded-full text-xs h-9">
              View History
            </Button>
          </div>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}

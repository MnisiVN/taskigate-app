import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Calendar, Clock, MapPin, User } from "lucide-react";
import { format, parseISO } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { formatName } from "@/lib/utils";

interface ScheduledTask {
  id: string;
  title: string;
  status: string;
  specific_date?: string;
  preferred_time?: string;
  location?: string;
  tasker_name?: string;
  client_name?: string;
}

export const CalendarTab = () => {
  const [tasks, setTasks] = useState<ScheduledTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<"client" | "tasker" | "admin">("client");

  useEffect(() => {
    loadScheduledTasks();
  }, []);

  const loadScheduledTasks = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("user_id", session.user.id)
        .single();

      setRole(profile?.role || "client");

      // Get tasks with dates
      const { data: tasksData } = await supabase
        .from("tasks")
        .select(`
          id,
          title,
          status,
          specific_date,
          preferred_time,
          location,
          client_id,
          bids!inner(tasker_id)
        `)
        .not("specific_date", "is", null)
        .or(
          profile?.role === "tasker"
            ? `bids.tasker_id.eq.${session.user.id}`
            : `client_id.eq.${session.user.id}`
        )
        .order("specific_date", { ascending: true });

      if (!tasksData) return;

      // Fetch related profiles
      const clientIds = [...new Set(tasksData.map((t) => t.client_id))];
      const taskerIds = [...new Set(tasksData.flatMap((t) => {
        const bids = t.bids as any;
        return Array.isArray(bids) ? bids.map((b: any) => b.tasker_id) : [];
      }))];

      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, first_name, last_name")
        .in("user_id", [...clientIds, ...taskerIds]);

      const profileMap = new Map(
        profiles?.map((p) => [p.user_id, formatName(p.first_name, p.last_name)]) || []
      );

      const enrichedTasks = tasksData.map((task) => {
        const bids = task.bids as any;
        const taskBids = Array.isArray(bids) ? bids : [];
        return {
          id: task.id,
          title: task.title,
          status: task.status,
          specific_date: task.specific_date,
          preferred_time: task.preferred_time,
          location: task.location,
          tasker_name: taskBids[0] ? profileMap.get(taskBids[0].tasker_id) : undefined,
          client_name: profileMap.get(task.client_id),
        };
      });

      setTasks(enrichedTasks);
    } catch (error) {
      console.error("Error loading scheduled tasks:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "open":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400";
      case "assigned":
      case "funded":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400";
      case "in_progress":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400";
      case "completed":
        return "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="p-6">
            <div className="space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-24" />
                </div>
                <Skeleton className="h-6 w-20" />
              </div>
              <div className="flex items-center gap-4">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-28" />
              </div>
              <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-32" />
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Calendar & Schedule</h2>
        <p className="text-muted-foreground">
          View your upcoming scheduled tasks and appointments.
        </p>
      </div>

      {tasks.length === 0 ? (
        <Card className="p-12 text-center">
          <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No Scheduled Tasks</h3>
          <p className="text-muted-foreground">
            You don't have any tasks with specific dates scheduled yet.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {tasks.map((task) => (
            <Card key={task.id} className="p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold mb-2">{task.title}</h3>
                  <Badge className={getStatusColor(task.status)}>
                    {task.status}
                  </Badge>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {task.specific_date && (
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span>{format(parseISO(task.specific_date), "PPP")}</span>
                  </div>
                )}

                {task.preferred_time && (
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span>{task.preferred_time}</span>
                  </div>
                )}

                {task.location && (
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span className="truncate">{task.location}</span>
                  </div>
                )}

                {role === "client" && task.tasker_name && (
                  <div className="flex items-center gap-2 text-sm">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span>Tasker: {task.tasker_name}</span>
                  </div>
                )}

                {role === "tasker" && task.client_name && (
                  <div className="flex items-center gap-2 text-sm">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span>Client: {task.client_name}</span>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

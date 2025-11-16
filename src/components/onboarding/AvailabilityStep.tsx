import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";

interface DayAvailability {
  day: number;
  name: string;
  isAvailable: boolean;
  startTime: string;
  endTime: string;
}

interface AvailabilityStepProps {
  userId: string;
  onComplete: () => void;
  onSkip: () => void;
}

const DAYS = [
  { day: 0, name: "Sunday" },
  { day: 1, name: "Monday" },
  { day: 2, name: "Tuesday" },
  { day: 3, name: "Wednesday" },
  { day: 4, name: "Thursday" },
  { day: 5, name: "Friday" },
  { day: 6, name: "Saturday" },
];

export default function AvailabilityStep({ userId, onComplete, onSkip }: AvailabilityStepProps) {
  const [availability, setAvailability] = useState<DayAvailability[]>(
    DAYS.map((d) => ({ ...d, isAvailable: true, startTime: "09:00", endTime: "17:00" }))
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchAvailability();
  }, [userId]);

  const fetchAvailability = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("tasker_availability")
        .select("*")
        .eq("tasker_id", userId);

      if (error) throw error;

      if (data && data.length > 0) {
        const mapped = DAYS.map((d) => {
          const existing = data.find((a) => a.day_of_week === d.day);
          return {
            ...d,
            isAvailable: existing?.is_available ?? true,
            startTime: existing?.start_time || "09:00",
            endTime: existing?.end_time || "17:00",
          };
        });
        setAvailability(mapped);
      }
    } catch (error) {
      console.error("Error fetching availability:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load availability.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleDay = (day: number) => {
    setAvailability((prev) =>
      prev.map((item) =>
        item.day === day ? { ...item, isAvailable: !item.isAvailable } : item
      )
    );
  };

  const handleTimeChange = (day: number, field: "startTime" | "endTime", value: string) => {
    setAvailability((prev) =>
      prev.map((item) => (item.day === day ? { ...item, [field]: value } : item))
    );
  };

  const handleSave = async () => {
    try {
      setSaving(true);

      // Delete existing availability
      await supabase.from("tasker_availability").delete().eq("tasker_id", userId);

      // Insert new availability
      const records = availability.map((item) => ({
        tasker_id: userId,
        day_of_week: item.day,
        start_time: item.startTime,
        end_time: item.endTime,
        is_available: item.isAvailable,
      }));

      const { error } = await supabase.from("tasker_availability").insert(records);

      if (error) throw error;

      toast({
        title: "Availability Saved",
        description: "Your working hours have been updated.",
      });

      onComplete();
    } catch (error) {
      console.error("Error saving availability:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to save availability. Please try again.",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        {availability.map((item) => (
          <div
            key={item.day}
            className={`border rounded-lg p-4 ${
              item.isAvailable ? "border-border" : "border-border bg-muted/50"
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <Label htmlFor={`day-${item.day}`} className="font-medium text-base">
                {item.name}
              </Label>
              <Switch
                id={`day-${item.day}`}
                checked={item.isAvailable}
                onCheckedChange={() => handleToggleDay(item.day)}
              />
            </div>

            {item.isAvailable && (
              <div className="flex gap-4 items-center">
                <div className="flex-1">
                  <Label htmlFor={`start-${item.day}`} className="text-xs text-muted-foreground">
                    Start Time
                  </Label>
                  <input
                    id={`start-${item.day}`}
                    type="time"
                    value={item.startTime}
                    onChange={(e) => handleTimeChange(item.day, "startTime", e.target.value)}
                    className="w-full mt-1 px-3 py-2 border border-border rounded-md bg-background"
                  />
                </div>
                <div className="flex-1">
                  <Label htmlFor={`end-${item.day}`} className="text-xs text-muted-foreground">
                    End Time
                  </Label>
                  <input
                    id={`end-${item.day}`}
                    type="time"
                    value={item.endTime}
                    onChange={(e) => handleTimeChange(item.day, "endTime", e.target.value)}
                    className="w-full mt-1 px-3 py-2 border border-border rounded-md bg-background"
                  />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex gap-3 pt-4">
        <Button onClick={handleSave} disabled={saving}>
          {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
          {saving ? "Saving..." : "Continue"}
        </Button>
        <Button variant="ghost" onClick={onSkip} disabled={saving}>
          Skip for now
        </Button>
      </div>
    </div>
  );
}

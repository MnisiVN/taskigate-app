import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Plus, X } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ServiceArea {
  id?: string;
  subcategoryId: number;
  subcategoryName?: string;
  location: string;
  pricingType: "hourly" | "fixed" | "per_unit";
  rate: number;
  description: string;
}

interface ServiceAreasStepProps {
  userId: string;
  onComplete: () => void;
  onSkip: () => void;
}

export default function ServiceAreasStep({ userId, onComplete, onSkip }: ServiceAreasStepProps) {
  const [serviceAreas, setServiceAreas] = useState<ServiceArea[]>([]);
  const [skills, setSkills] = useState<{ id: number; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [newArea, setNewArea] = useState<ServiceArea>({
    subcategoryId: 0,
    location: "",
    pricingType: "hourly",
    rate: 0,
    description: "",
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchData();
  }, [userId]);

  const fetchData = async () => {
    try {
      setLoading(true);

      // Fetch tasker skills
      const { data: skillsData, error: skillsError } = await supabase
        .from("tasker_skills")
        .select("subcategory_id, service_subcategories(id, name)")
        .eq("tasker_id", userId);

      if (skillsError) throw skillsError;

      const mappedSkills = (skillsData || []).map((s: any) => ({
        id: s.service_subcategories.id,
        name: s.service_subcategories.name,
      }));
      setSkills(mappedSkills);

      // Fetch existing service areas
      const { data: areasData, error: areasError } = await supabase
        .from("tasker_service_areas")
        .select("*, service_subcategories(name)")
        .eq("tasker_id", userId);

      if (areasError) throw areasError;

      const mappedAreas = (areasData || []).map((area: any) => ({
        id: area.id,
        subcategoryId: area.subcategory_id,
        subcategoryName: area.service_subcategories.name,
        location: area.location,
        pricingType: area.pricing_type,
        rate: parseFloat(area.rate),
        description: area.description || "",
      }));
      setServiceAreas(mappedAreas);
    } catch (error) {
      console.error("Error fetching data:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load data.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddArea = async () => {
    if (!newArea.subcategoryId || !newArea.location || newArea.rate <= 0) {
      toast({
        variant: "destructive",
        title: "Invalid Input",
        description: "Please fill in all required fields.",
      });
      return;
    }

    try {
      const { error } = await supabase.from("tasker_service_areas").insert({
        tasker_id: userId,
        subcategory_id: newArea.subcategoryId,
        location: newArea.location,
        pricing_type: newArea.pricingType,
        rate: newArea.rate,
        description: newArea.description || null,
      });

      if (error) throw error;

      toast({
        title: "Service Area Added",
        description: "Your service area has been added successfully.",
      });

      setNewArea({
        subcategoryId: 0,
        location: "",
        pricingType: "hourly",
        rate: 0,
        description: "",
      });
      setShowForm(false);
      fetchData();
    } catch (error) {
      console.error("Error adding service area:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to add service area.",
      });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase.from("tasker_service_areas").delete().eq("id", id);

      if (error) throw error;

      toast({
        title: "Deleted",
        description: "Service area removed.",
      });

      fetchData();
    } catch (error) {
      console.error("Error deleting:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to delete service area.",
      });
    }
  };

  const handleContinue = () => {
    if (serviceAreas.length === 0) {
      toast({
        title: "No Service Areas",
        description: "Consider adding at least one service area to receive relevant tasks.",
        variant: "default",
      });
    }
    onComplete();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (skills.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground mb-4">
          You need to select skills first before configuring service areas.
        </p>
        <Button variant="outline" onClick={onSkip}>
          Skip for now
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {serviceAreas.length > 0 && (
        <div className="space-y-3">
          {serviceAreas.map((area) => (
            <div key={area.id} className="border border-border rounded-lg p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h4 className="font-medium">{area.subcategoryName}</h4>
                  <p className="text-sm text-muted-foreground mt-1">
                    {area.location} • R{area.rate}/
                    {area.pricingType === "hourly"
                      ? "hr"
                      : area.pricingType === "fixed"
                      ? "job"
                      : "unit"}
                  </p>
                  {area.description && (
                    <p className="text-sm text-muted-foreground mt-2">{area.description}</p>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => area.id && handleDelete(area.id)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {!showForm ? (
        <Button onClick={() => setShowForm(true)} variant="outline" className="w-full">
          <Plus className="h-4 w-4 mr-2" />
          Add Service Area
        </Button>
      ) : (
        <div className="border border-border rounded-lg p-4 space-y-4">
          <div>
            <Label>Service/Skill</Label>
            <Select
              value={newArea.subcategoryId.toString()}
              onValueChange={(value) =>
                setNewArea({ ...newArea, subcategoryId: parseInt(value) })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a skill" />
              </SelectTrigger>
              <SelectContent>
                {skills.map((skill) => (
                  <SelectItem key={skill.id} value={skill.id.toString()}>
                    {skill.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Location/Area</Label>
            <Input
              placeholder="e.g., Cape Town CBD"
              value={newArea.location}
              onChange={(e) => setNewArea({ ...newArea, location: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Pricing Type</Label>
              <Select
                value={newArea.pricingType}
                onValueChange={(value: any) => setNewArea({ ...newArea, pricingType: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="hourly">Hourly Rate</SelectItem>
                  <SelectItem value="fixed">Fixed Price</SelectItem>
                  <SelectItem value="per_unit">Per Unit</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Rate (ZAR)</Label>
              <Input
                type="number"
                min="0"
                placeholder="0"
                value={newArea.rate || ""}
                onChange={(e) => setNewArea({ ...newArea, rate: parseFloat(e.target.value) || 0 })}
              />
            </div>
          </div>

          <div>
            <Label>Description (optional)</Label>
            <Textarea
              placeholder="Additional details about this service..."
              value={newArea.description}
              onChange={(e) => setNewArea({ ...newArea, description: e.target.value })}
              rows={3}
            />
          </div>

          <div className="flex gap-2">
            <Button onClick={handleAddArea}>Add</Button>
            <Button variant="ghost" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      <div className="flex gap-3 pt-4">
        <Button onClick={handleContinue} disabled={saving}>
          Complete Onboarding
        </Button>
        <Button variant="ghost" onClick={onSkip} disabled={saving}>
          Skip for now
        </Button>
      </div>
    </div>
  );
}

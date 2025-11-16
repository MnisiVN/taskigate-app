import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, CheckCircle2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface Category {
  id: number;
  name: string;
  subcategories: Subcategory[];
}

interface Subcategory {
  id: number;
  name: string;
  category_id: number;
}

interface SkillsStepProps {
  userId: string;
  onComplete: () => void;
  onSkip: () => void;
}

export default function SkillsStep({ userId, onComplete, onSkip }: SkillsStepProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedSkills, setSelectedSkills] = useState<{ subcategoryId: number; experience: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchCategoriesAndSkills();
  }, [userId]);

  const fetchCategoriesAndSkills = async () => {
    try {
      setLoading(true);

      // Fetch categories
      const { data: categoriesData, error: categoriesError } = await supabase
        .from("service_categories")
        .select("id, name")
        .eq("is_active", true)
        .order("sort_order");

      if (categoriesError) throw categoriesError;

      // Fetch subcategories
      const { data: subcategoriesData, error: subcategoriesError } = await supabase
        .from("service_subcategories")
        .select("id, name, category_id")
        .eq("is_active", true);

      if (subcategoriesError) throw subcategoriesError;

      // Fetch existing skills
      const { data: existingSkills, error: skillsError } = await supabase
        .from("tasker_skills")
        .select("subcategory_id, experience_years")
        .eq("tasker_id", userId);

      if (skillsError) throw skillsError;

      // Organize data
      const organized = (categoriesData || []).map((cat) => ({
        ...cat,
        subcategories: (subcategoriesData || []).filter((sub) => sub.category_id === cat.id),
      }));

      setCategories(organized);

      if (existingSkills) {
        setSelectedSkills(
          existingSkills.map((skill) => ({
            subcategoryId: skill.subcategory_id,
            experience: skill.experience_years || 0,
          }))
        );
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load skills. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSkill = (subcategoryId: number) => {
    setSelectedSkills((prev) => {
      const exists = prev.find((s) => s.subcategoryId === subcategoryId);
      if (exists) {
        return prev.filter((s) => s.subcategoryId !== subcategoryId);
      } else {
        return [...prev, { subcategoryId, experience: 0 }];
      }
    });
  };

  const handleExperienceChange = (subcategoryId: number, years: number) => {
    setSelectedSkills((prev) =>
      prev.map((skill) =>
        skill.subcategoryId === subcategoryId
          ? { ...skill, experience: Math.max(0, Math.min(50, years)) }
          : skill
      )
    );
  };

  const handleSave = async () => {
    if (selectedSkills.length === 0) {
      toast({
        variant: "destructive",
        title: "No Skills Selected",
        description: "Please select at least one skill to continue.",
      });
      return;
    }

    try {
      setSaving(true);

      // Delete existing skills
      await supabase.from("tasker_skills").delete().eq("tasker_id", userId);

      // Insert new skills
      const { error } = await supabase.from("tasker_skills").insert(
        selectedSkills.map((skill) => ({
          tasker_id: userId,
          subcategory_id: skill.subcategoryId,
          experience_years: skill.experience,
        }))
      );

      if (error) throw error;

      toast({
        title: "Skills Saved",
        description: "Your skills have been updated successfully.",
      });

      onComplete();
    } catch (error) {
      console.error("Error saving skills:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to save skills. Please try again.",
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
      <div className="space-y-6">
        {categories.map((category) => (
          <div key={category.id} className="space-y-3">
            <h3 className="font-semibold text-lg">{category.name}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {category.subcategories.map((subcategory) => {
                const isSelected = selectedSkills.some(
                  (s) => s.subcategoryId === subcategory.id
                );
                const skill = selectedSkills.find((s) => s.subcategoryId === subcategory.id);

                return (
                  <div
                    key={subcategory.id}
                    className={`border rounded-lg p-4 ${
                      isSelected ? "border-primary bg-primary/5" : "border-border"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <Checkbox
                        id={`skill-${subcategory.id}`}
                        checked={isSelected}
                        onCheckedChange={() => handleToggleSkill(subcategory.id)}
                      />
                      <div className="flex-1 space-y-2">
                        <Label
                          htmlFor={`skill-${subcategory.id}`}
                          className="font-medium cursor-pointer"
                        >
                          {subcategory.name}
                        </Label>
                        {isSelected && (
                          <div className="space-y-1">
                            <Label
                              htmlFor={`exp-${subcategory.id}`}
                              className="text-xs text-muted-foreground"
                            >
                              Years of experience
                            </Label>
                            <Input
                              id={`exp-${subcategory.id}`}
                              type="number"
                              min="0"
                              max="50"
                              value={skill?.experience || 0}
                              onChange={(e) =>
                                handleExperienceChange(
                                  subcategory.id,
                                  parseInt(e.target.value) || 0
                                )
                              }
                              className="h-8"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {selectedSkills.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm text-muted-foreground">Selected:</span>
          {selectedSkills.map((skill) => {
            const subcategory = categories
              .flatMap((c) => c.subcategories)
              .find((s) => s.id === skill.subcategoryId);
            return (
              <Badge key={skill.subcategoryId} variant="secondary">
                {subcategory?.name}
                {skill.experience > 0 && ` (${skill.experience}y)`}
              </Badge>
            );
          })}
        </div>
      )}

      <div className="flex gap-3 pt-4">
        <Button onClick={handleSave} disabled={saving || selectedSkills.length === 0}>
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

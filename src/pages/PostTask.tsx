import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useServiceCategories } from "@/hooks/useServiceCategories";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { ArrowLeft, Loader2 } from "lucide-react";

export default function PostTask() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const { categories } = useServiceCategories();
  
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    category_slug: "",
    category: "",
    title: "",
    description: "",
    budget: "",
    budget_type: "fixed",
    location: "",
    location_type: "in-person",
    is_urgent: false,
    date_option: "flexible",
    specific_date: "",
  });

  const handleNext = () => {
    if (step === 1 && !formData.category_slug) {
      toast({
        variant: 'destructive',
        title: 'Category required',
        description: 'Please select a category',
      });
      return;
    }
    
    if (step === 2 && (!formData.title || !formData.description)) {
      toast({
        variant: 'destructive',
        title: 'Details required',
        description: 'Please fill in all required fields',
      });
      return;
    }
    
    if (step === 3 && !formData.budget) {
      toast({
        variant: 'destructive',
        title: 'Budget required',
        description: 'Please enter your budget',
      });
      return;
    }
    
    if (step < 4) {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    } else {
      navigate(-1);
    }
  };

  const handleSubmit = async () => {
    if (!user) return;
    
    try {
      setSubmitting(true);
      
      const { error } = await supabase
        .from('tasks')
        .insert({
          client_id: user.id,
          category_slug: formData.category_slug,
          category: formData.category,
          title: formData.title,
          description: formData.description,
          budget: parseFloat(formData.budget),
          budget_type: formData.budget_type,
          location: formData.location || null,
          location_type: formData.location_type,
          is_urgent: formData.is_urgent,
          date_option: formData.date_option,
          specific_date: formData.specific_date || null,
          status: 'open',
        });
      
      if (error) throw error;
      
      toast({
        title: 'Task posted successfully!',
        description: 'Taskers can now bid on your task',
      });
      
      navigate('/my-tasks');
      
    } catch (error) {
      console.error('Error posting task:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to post task',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="flex items-center gap-3 p-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleBack}
            className="rounded-full"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-lg font-semibold">Post a Task</h1>
            <p className="text-sm text-muted-foreground">Step {step} of 4</p>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto p-4">
        {/* Progress Bar */}
        <div className="mb-6">
          <div className="flex gap-2">
            {[1, 2, 3, 4].map((s) => (
              <div
                key={s}
                className={`h-2 flex-1 rounded-full transition-all ${
                  s <= step ? 'bg-primary' : 'bg-muted'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Step 1: Category Selection */}
        {step === 1 && (
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div>
                <h2 className="text-xl font-semibold mb-2">Select Category</h2>
                <p className="text-muted-foreground">
                  Choose the category that best fits your task
                </p>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setFormData({
                        ...formData,
                        category_slug: cat.slug,
                        category: cat.name,
                      });
                    }}
                    className={`p-4 rounded-xl border-2 transition-all text-left ${
                      formData.category_slug === cat.slug
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <div className="text-3xl mb-2">{cat.icon}</div>
                    <p className="font-medium text-sm">{cat.name}</p>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Task Details */}
        {step === 2 && (
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div>
                <h2 className="text-xl font-semibold mb-2">Task Details</h2>
                <p className="text-muted-foreground">
                  Describe what you need done
                </p>
              </div>
              
              <div>
                <Label htmlFor="title">Task Title *</Label>
                <Input
                  id="title"
                  placeholder="e.g., Fix leaking kitchen faucet"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
              </div>
              
              <div>
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  placeholder="Provide as much detail as possible about the task..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={6}
                />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 3: Budget */}
        {step === 3 && (
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div>
                <h2 className="text-xl font-semibold mb-2">Set Your Budget</h2>
                <p className="text-muted-foreground">
                  How much are you willing to pay?
                </p>
              </div>
              
              <RadioGroup
                value={formData.budget_type}
                onValueChange={(value) => setFormData({ ...formData, budget_type: value })}
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="fixed" id="fixed" />
                  <Label htmlFor="fixed">Fixed Price</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="hourly" id="hourly" />
                  <Label htmlFor="hourly">Hourly Rate</Label>
                </div>
              </RadioGroup>
              
              <div>
                <Label htmlFor="budget">
                  {formData.budget_type === 'fixed' ? 'Budget Amount (ZAR)' : 'Hourly Rate (ZAR)'}
                </Label>
                <Input
                  id="budget"
                  type="number"
                  placeholder="0.00"
                  value={formData.budget}
                  onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                />
              </div>
              
              <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                <div>
                  <p className="font-medium">Mark as Urgent</p>
                  <p className="text-sm text-muted-foreground">
                    Get more attention from taskers
                  </p>
                </div>
                <Switch
                  checked={formData.is_urgent}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_urgent: checked })}
                />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 4: Location & Timing */}
        {step === 4 && (
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div>
                <h2 className="text-xl font-semibold mb-2">Location & Timing</h2>
                <p className="text-muted-foreground">
                  Where and when should the task be done?
                </p>
              </div>
              
              <RadioGroup
                value={formData.location_type}
                onValueChange={(value) => setFormData({ ...formData, location_type: value })}
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="in-person" id="in-person" />
                  <Label htmlFor="in-person">In Person</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="remote" id="remote" />
                  <Label htmlFor="remote">Remote</Label>
                </div>
              </RadioGroup>
              
              {formData.location_type === 'in-person' && (
                <div>
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    placeholder="Enter address or area"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  />
                </div>
              )}
              
              <div>
                <Label>When do you need this done?</Label>
                <RadioGroup
                  value={formData.date_option}
                  onValueChange={(value) => setFormData({ ...formData, date_option: value })}
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="flexible" id="flexible" />
                    <Label htmlFor="flexible">I'm flexible</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="specific" id="specific" />
                    <Label htmlFor="specific">On a specific date</Label>
                  </div>
                </RadioGroup>
              </div>
              
              {formData.date_option === 'specific' && (
                <div>
                  <Label htmlFor="date">Date</Label>
                  <Input
                    id="date"
                    type="date"
                    value={formData.specific_date}
                    onChange={(e) => setFormData({ ...formData, specific_date: e.target.value })}
                  />
                </div>
              )}
              
              {/* Review */}
              <div className="pt-4 border-t border-border">
                <h3 className="font-semibold mb-3">Review Your Task</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Category:</span>
                    <Badge>{formData.category}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Budget:</span>
                    <span className="font-semibold">R{formData.budget}</span>
                  </div>
                  {formData.is_urgent && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Priority:</span>
                      <Badge variant="destructive">Urgent</Badge>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3 mt-6">
          {step > 1 && (
            <Button variant="outline" onClick={handleBack} className="flex-1">
              Back
            </Button>
          )}
          
          {step < 4 ? (
            <Button onClick={handleNext} className="flex-1">
              Next
            </Button>
          ) : (
            <Button onClick={handleSubmit} disabled={submitting} className="flex-1">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Posting...
                </>
              ) : (
                'Post Task'
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

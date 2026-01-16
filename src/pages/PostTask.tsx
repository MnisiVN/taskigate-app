import { useState, useRef, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LocationAutocomplete } from "@/components/LocationAutocomplete";
import { MapPin, DollarSign, Image as ImageIcon, Search, CheckCircle2, AlertCircle, TrendingUp, Calendar as CalendarIcon, Clock, X, Upload, ArrowLeft, Lightbulb, Layers, Shield } from "lucide-react";
import { getCategoryIcon } from "@/lib/iconMapping";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { useLocation } from "react-router-dom";
import { useServiceCategories, useServiceSubcategories, useServicePriceHint, useSearchServices } from "@/hooks/useServiceCategories";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { format } from "date-fns";
import { useFormMode } from "@/contexts/FormModeContext";
import { useScrollDirection } from "@/hooks/useScrollDirection";
const categoryColors = [{
  bg: "bg-blue-100 dark:bg-blue-900/30",
  text: "text-blue-600 dark:text-blue-400"
}, {
  bg: "bg-green-100 dark:bg-green-900/30",
  text: "text-green-600 dark:text-green-400"
}, {
  bg: "bg-purple-100 dark:bg-purple-900/30",
  text: "text-purple-600 dark:text-purple-400"
}, {
  bg: "bg-orange-100 dark:bg-orange-900/30",
  text: "text-orange-600 dark:text-orange-400"
}, {
  bg: "bg-pink-100 dark:bg-pink-900/30",
  text: "text-pink-600 dark:text-pink-400"
}, {
  bg: "bg-cyan-100 dark:bg-cyan-900/30",
  text: "text-cyan-600 dark:text-cyan-400"
}, {
  bg: "bg-amber-100 dark:bg-amber-900/30",
  text: "text-amber-600 dark:text-amber-400"
}, {
  bg: "bg-indigo-100 dark:bg-indigo-900/30",
  text: "text-indigo-600 dark:text-indigo-400"
}, {
  bg: "bg-rose-100 dark:bg-rose-900/30",
  text: "text-rose-600 dark:text-rose-400"
}, {
  bg: "bg-teal-100 dark:bg-teal-900/30",
  text: "text-teal-600 dark:text-teal-400"
}, {
  bg: "bg-lime-100 dark:bg-lime-900/30",
  text: "text-lime-600 dark:text-lime-400"
}, {
  bg: "bg-violet-100 dark:bg-violet-900/30",
  text: "text-violet-600 dark:text-violet-400"
}];
const normalSteps = [{
  id: 1,
  name: "category",
  label: "Category"
}, {
  id: 2,
  name: "subcategory",
  label: "Service"
}, {
  id: 3,
  name: "details",
  label: "Details"
}, {
  id: 4,
  name: "budget",
  label: "Budget"
}, {
  id: 5,
  name: "location",
  label: "Location"
}];
const preSelectedCategorySteps = [{
  id: 1,
  name: "subcategory",
  label: "Service"
}, {
  id: 2,
  name: "details",
  label: "Details"
}, {
  id: 3,
  name: "budget",
  label: "Budget"
}, {
  id: 4,
  name: "location",
  label: "Location"
}];
const templateSteps = [{
  id: 1,
  name: "details",
  label: "Details"
}, {
  id: 2,
  name: "budget",
  label: "Budget"
}, {
  id: 3,
  name: "location",
  label: "Location"
}];
const taskSchema = z.object({
  categoryId: z.number().min(1, "Please select a category"),
  subcategoryId: z.number().min(1, "Please select a service"),
  title: z.string().min(10, "Title must be at least 10 characters").max(200, "Title must be less than 200 characters"),
  description: z.string().min(30, "Please provide more details (minimum 30 characters)").max(5000, "Description is too long (max 5000 characters)"),
  locationType: z.enum(["in-person", "remote"]),
  location: z.string().optional(),
  budgetType: z.enum(["fixed", "hourly"]),
  minBudget: z.string().optional(),
  maxBudget: z.string().optional(),
  hourlyRate: z.string().optional(),
  estimatedHours: z.string().optional(),
  dateOption: z.enum(["on-date", "before-date", "flexible"]),
  specificDate: z.string().optional(),
  hasPreferredTime: z.boolean().optional(),
  preferredTime: z.string().optional(),
  isUrgent: z.boolean().optional()
}).refine(data => {
  if (data.locationType === "in-person") {
    return data.location && data.location.length >= 3 && data.location.length <= 200;
  }
  return true;
}, {
  message: "Please enter a valid location for in-person tasks",
  path: ["location"]
}).refine(data => {
  if (data.budgetType === "fixed") {
    const min = parseFloat(data.minBudget || "0");
    const max = parseFloat(data.maxBudget || "0");
    return min > 0 && max > 0 && max >= min;
  }
  const hourlyRate = parseFloat(data.hourlyRate || "0");
  const estimatedHours = parseFloat(data.estimatedHours || "0");
  return hourlyRate > 0 && estimatedHours > 0;
}, {
  message: "Please provide valid budget information",
  path: ["minBudget"]
});
type TaskFormData = z.infer<typeof taskSchema>;

const PostTask = () => {
  const {
    toast
  } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const { registerForm } = useFormMode();
  
  // Register this component as an active form to prevent disruptive query invalidations
  useEffect(() => {
    const unregister = registerForm();
    return unregister;
  }, [registerForm]);
  
  const templateData = location.state as {
    templateTitle?: string;
    templateCategory?: string;
    templateSubcategorySlug?: string;
    templateDescription?: string;
    templateMinBudget?: string;
    templateMaxBudget?: string;
    preSelectedCategoryId?: number;
    preSelectedCategoryName?: string;
    // Rebook fields
    rebookFromTaskId?: string;
    rebookTitle?: string;
    rebookDescription?: string;
    rebookCategorySlug?: string;
    rebookLocation?: string;
    rebookBudget?: number;
    preferredTaskerId?: string;
    preferredTaskerName?: string;
  } | null;
  
  const isRebookMode = !!templateData?.rebookFromTaskId;
  const isTemplateMode = !!templateData && !!templateData.templateTitle && !isRebookMode;
  const hasPreSelectedCategory = !!templateData?.preSelectedCategoryId && !isTemplateMode && !isRebookMode;
  
  // Rebook mode uses same 3-step flow as template mode (Details, Budget, Location)
  const steps = isTemplateMode || isRebookMode ? templateSteps : hasPreSelectedCategory ? preSelectedCategorySteps : normalSteps;
  const [currentStep, setCurrentStep] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(templateData?.preSelectedCategoryId || null);
  const [selectedSubcategorySlug, setSelectedSubcategorySlug] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [locationCoords, setLocationCoords] = useState<{ lat: number; lng: number } | null>(null);
  const isBottomBarVisible = useScrollDirection();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const {
    data: categories,
    isLoading: loadingCategories
  } = useServiceCategories();
  const {
    data: subcategories,
    isLoading: loadingSubcategories
  } = useServiceSubcategories(selectedCategoryId || undefined);
  const {
    data: priceHint
  } = useServicePriceHint(selectedSubcategorySlug);
  const {
    data: searchResults
  } = useSearchServices(searchTerm);
  const form = useForm<TaskFormData>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      categoryId: 0,
      subcategoryId: 0,
      title: "",
      description: "",
      locationType: "in-person",
      location: "",
      budgetType: "fixed",
      minBudget: "",
      maxBudget: "",
      hourlyRate: "",
      estimatedHours: "",
      dateOption: "flexible",
      specificDate: "",
      hasPreferredTime: false,
      preferredTime: "",
      isUrgent: false
    }
  });

  // Handle rebook mode data pre-fill
  useEffect(() => {
    if (isRebookMode && templateData && !sessionStorage.getItem("pendingTask")) {
      // Pre-fill form fields from rebook data
      if (templateData.rebookTitle) {
        form.setValue("title", templateData.rebookTitle);
      }
      if (templateData.rebookDescription) {
        form.setValue("description", templateData.rebookDescription);
      }
      if (templateData.rebookBudget) {
        form.setValue("maxBudget", templateData.rebookBudget.toString());
        form.setValue("minBudget", Math.round(templateData.rebookBudget * 0.8).toString());
      }
      if (templateData.rebookLocation) {
        form.setValue("location", templateData.rebookLocation);
        form.setValue("locationType", templateData.rebookLocation === "Remote" ? "remote" : "in-person");
      }
      
      // Set category slug for rebook
      if (templateData.rebookCategorySlug) {
        setSelectedSubcategorySlug(templateData.rebookCategorySlug);
      }
      
      setCurrentStep(1);
      return;
    }
  }, [isRebookMode, templateData, form]);

  // Handle template data or restore pending task
  useEffect(() => {
    // Skip if in rebook mode
    if (isRebookMode) return;
    
    // Check for template data first (only in template mode, not pre-selected category mode)
    if (isTemplateMode && categories && !sessionStorage.getItem("pendingTask")) {
      // Find matching category and subcategory
      if (templateData?.templateCategory) {
        const matchingCategory = categories.find(cat => cat.name.toLowerCase().includes(templateData.templateCategory?.toLowerCase() || ""));
        if (matchingCategory) {
          setSelectedCategoryId(matchingCategory.id);
          form.setValue("categoryId", matchingCategory.id);
        }
      }

      // Pre-fill form fields
      if (templateData.templateTitle) {
        form.setValue("title", templateData.templateTitle);
      }
      if (templateData.templateDescription) {
        form.setValue("description", templateData.templateDescription);
      }
      if (templateData.templateMinBudget) {
        form.setValue("minBudget", templateData.templateMinBudget);
      }
      if (templateData.templateMaxBudget) {
        form.setValue("maxBudget", templateData.templateMaxBudget);
      }

      // Start at step 1 (which is Details in template mode)
      setCurrentStep(1);
      return;
    }

    // Restore pending task data
    const pendingTask = sessionStorage.getItem("pendingTask");
    if (pendingTask) {
      try {
        const taskData = JSON.parse(pendingTask);
        setCurrentStep(taskData.currentStep || 1);
        setSelectedCategoryId(taskData.selectedCategoryId || null);
        setSelectedSubcategorySlug(taskData.selectedSubcategorySlug || "");
        setUploadedPhotos(taskData.uploadedPhotos || []);

        // Restore form values
        Object.keys(taskData).forEach(key => {
          if (key !== "currentStep" && key !== "selectedCategoryId" && key !== "selectedSubcategorySlug" && key !== "uploadedPhotos") {
            form.setValue(key as any, taskData[key]);
          }
        });
      } catch (error) {
        console.error("Failed to restore task data:", error);
      }
    }
  }, [form, toast, isTemplateMode, isRebookMode, templateData, categories]);

  // Set form value when pre-selected category is provided
  useEffect(() => {
    if (hasPreSelectedCategory && templateData?.preSelectedCategoryId) {
      form.setValue("categoryId", templateData.preSelectedCategoryId);
    }
  }, [hasPreSelectedCategory, templateData?.preSelectedCategoryId, form]);

  // Auto-select subcategory when using template (NOT for pre-selected category mode)
  useEffect(() => {
    if (isTemplateMode && templateData?.templateSubcategorySlug && subcategories && subcategories.length > 0 && !form.getValues("subcategoryId")) {
      // Only auto-select in template mode with a specific subcategory slug
      const targetSubcategory = subcategories.find(sub => sub.slug === templateData.templateSubcategorySlug);

      if (targetSubcategory) {
        form.setValue("subcategoryId", targetSubcategory.id);
        setSelectedSubcategorySlug(targetSubcategory.slug);
      }
    }
  }, [isTemplateMode, templateData, subcategories, form]);
  const selectedCategory = categories?.find(c => c.id === selectedCategoryId);
  const selectedSubcategory = subcategories?.find(s => s.id === form.watch("subcategoryId"));
  const handleCategorySelect = (categoryId: number) => {
    setSelectedCategoryId(categoryId);
    form.setValue("categoryId", categoryId);
    form.setValue("subcategoryId", 0);
    setCurrentStep(2);
  };
  const handleSubcategorySelect = (subcategoryId: number, slug: string) => {
    form.setValue("subcategoryId", subcategoryId);
    setSelectedSubcategorySlug(slug);
    // Go to next step (Details): step 3 for normal mode, step 2 for pre-selected category mode
    setCurrentStep(hasPreSelectedCategory ? 2 : 3);
  };
  const handleNext = async () => {
    let isValid = false;
    if (isTemplateMode || isRebookMode) {
      // Template/Rebook mode: 3 steps (Details, Budget, Location)
      switch (currentStep) {
        case 1:
          // Details
          isValid = await form.trigger(["title", "description"]);
          break;
        case 2:
          // Budget
          if (form.getValues("budgetType") === "fixed") {
            isValid = await form.trigger(["minBudget", "maxBudget"]);
          } else {
            isValid = await form.trigger(["hourlyRate", "estimatedHours"]);
          }
          break;
        case 3:
          // Location - Final step
          if (form.getValues("locationType") === "in-person") {
            isValid = await form.trigger(["location"]);
          } else {
            isValid = true;
          }
          break;
      }
    } else if (hasPreSelectedCategory) {
      // Pre-selected category mode: 4 steps (Service, Details, Budget, Location)
      switch (currentStep) {
        case 1:
          // Service/Subcategory
          isValid = form.getValues("subcategoryId") > 0;
          break;
        case 2:
          // Details
          isValid = await form.trigger(["title", "description"]);
          break;
        case 3:
          // Budget
          if (form.getValues("budgetType") === "fixed") {
            isValid = await form.trigger(["minBudget", "maxBudget"]);
          } else {
            isValid = await form.trigger(["hourlyRate", "estimatedHours"]);
          }
          break;
        case 4:
          // Location - Final step
          if (form.getValues("locationType") === "in-person") {
            isValid = await form.trigger(["location"]);
          } else {
            isValid = true;
          }
          break;
      }
    } else {
      // Normal mode: 5 steps (Category, Service, Details, Budget, Location)
      switch (currentStep) {
        case 1:
          isValid = form.getValues("categoryId") > 0;
          break;
        case 2:
          isValid = form.getValues("subcategoryId") > 0;
          break;
        case 3:
          isValid = await form.trigger(["title", "description"]);
          break;
        case 4:
          if (form.getValues("budgetType") === "fixed") {
            isValid = await form.trigger(["minBudget", "maxBudget"]);
          } else {
            isValid = await form.trigger(["hourlyRate", "estimatedHours"]);
          }
          break;
        case 5:
          if (form.getValues("locationType") === "in-person") {
            isValid = await form.trigger(["location"]);
          } else {
            isValid = true;
          }
          break;
      }
    }
    if (isValid) {
      const maxSteps = steps.length;
      if (currentStep < maxSteps) {
        setCurrentStep(currentStep + 1);
      } else {
        await handleSubmit();
      }
    } else {
      toast({
        title: "Please complete this step",
        description: "Fill in all required fields before continuing",
        variant: "destructive"
      });
    }
  };
  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    // Check if adding these files would exceed the 4 image limit
    const totalImages = uploadedPhotos.length + files.length;
    if (totalImages > 4) {
      const remaining = 4 - uploadedPhotos.length;
      toast({
        title: "Photo limit reached",
        description: remaining > 0 ? `You can only upload ${remaining} more photo${remaining === 1 ? "" : "s"}. Maximum 4 photos allowed.` : "Maximum 4 photos allowed. Please remove some photos before adding more.",
        variant: "destructive"
      });
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      return;
    }
    setIsUploading(true);
    try {
      // Convert files to base64 for temporary storage
      const filePromises = Array.from(files).map(async file => {
        return new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      });
      const base64Files = await Promise.all(filePromises);
      setUploadedPhotos([...uploadedPhotos, ...base64Files]);
    } catch (error: any) {
      console.error("Upload error:", error);
      const errorMsg = error?.message?.toLowerCase() || "";
      const friendlyMsg = errorMsg.includes("size") || errorMsg.includes("large") ? "One or more photos are too large. Please use smaller files (max 10MB each)." : errorMsg.includes("type") || errorMsg.includes("format") ? "Unsupported file type. Please use JPG, PNG, or other common image formats." : "We couldn't add your photos. Please check your files and try again.";
      toast({
        title: "Couldn't add photos",
        description: friendlyMsg,
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };
  const handleRemovePhoto = (urlToRemove: string) => {
    setUploadedPhotos(uploadedPhotos.filter(url => url !== urlToRemove));
  };
  const handleSubmit = async () => {
    // In template mode (but not rebook mode), make sure category/service are set before validating
    if (isTemplateMode && !isRebookMode) {
      const categoryId = form.getValues("categoryId");
      const subcategoryId = form.getValues("subcategoryId");
      try {
        if ((!categoryId || categoryId === 0) && categories && categories.length > 0) {
          const match = templateData?.templateCategory ? categories.find(c => c.name.toLowerCase().includes(templateData.templateCategory!.toLowerCase())) : undefined;
          const cat = match || categories[0];
          setSelectedCategoryId(cat.id);
          form.setValue("categoryId", cat.id);
        }
        const finalCategoryId = form.getValues("categoryId");
        if ((!subcategoryId || subcategoryId === 0) && finalCategoryId) {
          const {
            data: subs
          } = await supabase.from("service_subcategories").select("*").eq("is_active", true).eq("category_id", finalCategoryId).order("name").limit(1);
          if (subs && subs.length > 0) {
            form.setValue("subcategoryId", subs[0].id);
            setSelectedSubcategorySlug(subs[0].slug);
          }
        }
      } catch (_) {
        // Ignore and continue to validation
      }
    }
    
    // In rebook mode, skip category/subcategory validation as we use the slug directly
    if (isRebookMode) {
      // Set dummy values to pass validation
      form.setValue("categoryId", 1);
      form.setValue("subcategoryId", 1);
    }
    const isValid = await form.trigger();
    if (!isValid) {
      const errors = form.formState.errors as any;
      const firstKey = Object.keys(errors)[0];
      const firstMsg = firstKey ? errors[firstKey]?.message || "Please fill in all required fields" : "Please fill in all required fields";
      toast({
        title: "Form incomplete",
        description: String(firstMsg),
        variant: "destructive"
      });
      return;
    }
    setIsSubmitting(true);
    try {
      const formData = form.getValues();
      const {
        data: {
          user
        }
      } = await supabase.auth.getUser();
      if (!user) {
        // Save form data to sessionStorage
        const taskData = {
          ...formData,
          selectedCategoryId,
          selectedSubcategorySlug,
          uploadedPhotos,
          currentStep
        };
        sessionStorage.setItem("pendingTask", JSON.stringify(taskData));
        navigate("/login?returnTo=post-task");
        return;
      }

      // Upload photos to storage if there are any
      let photoUrls: string[] = [];
      if (uploadedPhotos.length > 0) {
        const uploadPromises = uploadedPhotos.map(async photo => {
          // If it's already a URL (from previous session), keep it
          if (photo.startsWith("http")) return photo;

          // Convert base64 to blob and upload
          const response = await fetch(photo);
          const blob = await response.blob();
          const fileExt = blob.type.split("/")[1] || "jpg";
          const fileName = `${user.id}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
          const {
            data,
            error
          } = await supabase.storage.from("task-attachments").upload(fileName, blob, {
            cacheControl: "3600",
            upsert: false
          });
          if (error) throw error;
          const {
            data: {
              publicUrl
            }
          } = supabase.storage.from("task-attachments").getPublicUrl(data.path);
          return publicUrl;
        });
        photoUrls = await Promise.all(uploadPromises);
      }

      // Resolve slugs just before submit to avoid race conditions
      // For rebook mode, use the rebookCategorySlug; otherwise use selected subcategory
      const subcategorySlug = isRebookMode && templateData?.rebookCategorySlug 
        ? templateData.rebookCategorySlug 
        : (selectedSubcategory?.slug || selectedSubcategorySlug || "");
      const budget = formData.budgetType === "fixed" ? parseFloat(formData.maxBudget || "0") : parseFloat(formData.hourlyRate || "0");
      
      // Include preferred_tasker_id if in rebook mode with a preferred tasker
      const preferredTaskerId = isRebookMode && templateData?.preferredTaskerId 
        ? templateData.preferredTaskerId 
        : null;
      
      const {
        error
      } = await supabase.from("tasks").insert({
        client_id: user.id,
        title: formData.title,
        description: formData.description,
        category: subcategorySlug,
        category_slug: subcategorySlug,
        location: formData.locationType === "remote" ? "Remote" : formData.location || "",
        location_type: formData.locationType,
        latitude: formData.locationType === "in-person" && locationCoords ? locationCoords.lat : null,
        longitude: formData.locationType === "in-person" && locationCoords ? locationCoords.lng : null,
        budget: budget,
        budget_type: formData.budgetType,
        min_budget: formData.budgetType === "fixed" ? parseFloat(formData.minBudget || "0") : null,
        max_budget: formData.budgetType === "fixed" ? parseFloat(formData.maxBudget || "0") : null,
        hourly_rate: formData.budgetType === "hourly" ? parseFloat(formData.hourlyRate || "0") : null,
        estimated_hours: formData.budgetType === "hourly" ? parseFloat(formData.estimatedHours || "0") : null,
        date_option: formData.dateOption,
        specific_date: formData.specificDate ? new Date(formData.specificDate).toISOString() : null,
        has_preferred_time: formData.hasPreferredTime || false,
        preferred_time: formData.preferredTime || null,
        is_urgent: formData.isUrgent || false,
        status: "open",
        attachments: photoUrls,
        preferred_tasker_id: preferredTaskerId
      });
      if (error) throw error;

      // Clear pending task data
      sessionStorage.removeItem("pendingTask");
      navigate("/my-tasks");
    } catch (error: any) {
      console.error("Error posting task:", error);
      const errorMsg = error?.message?.toLowerCase() || "";
      let friendlyMsg = "We couldn't post your task. Please try again.";
      if (errorMsg.includes("network") || errorMsg.includes("fetch")) {
        friendlyMsg = "Connection problem. Please check your internet and try again.";
      } else if (errorMsg.includes("permission") || errorMsg.includes("auth")) {
        friendlyMsg = "Session expired. Please sign in again to post your task.";
      } else if (errorMsg.includes("storage") || errorMsg.includes("upload")) {
        friendlyMsg = "We couldn't upload your photos. Try posting without photos or with smaller files.";
      }
      toast({
        title: "Couldn't post task",
        description: friendlyMsg,
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  return <div className="min-h-screen bg-background pb-20 md:pb-4">
      {/* Desktop Header */}
      <div className="hidden md:block">
        <Header />
      </div>

      {/* Mobile Sticky Header */}
      <div className="md:hidden bg-card border-b sticky top-0 z-50 shadow-sm">
        <div className="flex items-center gap-3 px-4 py-3">
          <Button variant="outline" size="icon" onClick={e => {
          e.preventDefault();
          e.stopPropagation();
          currentStep > 1 ? handleBack() : navigate(-1);
        }} className="h-10 w-10 border-border bg-muted/20 text-foreground hover:bg-muted/40" type="button">
            <ArrowLeft className="h-6 w-6" />
          </Button>
          <div className="flex-1">
            <h1 className="text-base font-semibold">
              {isRebookMode ? 'Book Again' : 'Post a Task'}
            </h1>
            <p className="text-xs text-muted-foreground">
              {isRebookMode && templateData?.preferredTaskerName 
                ? `Inviting ${templateData.preferredTaskerName} to bid` 
                : `Step ${currentStep} of ${steps.length}`}
            </p>
          </div>
        </div>

        {/* Mobile Progress Bar */}
        <div className="px-4 pb-3">
          <div className="flex gap-1">
            {steps.map(step => <div key={step.id} className={cn("h-1 flex-1 rounded-full transition-all duration-300", currentStep >= step.id ? "bg-primary" : "bg-muted")} />)}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 md:px-6 py-6 md:py-12">
        {/* Desktop Progress Section */}
        <div className="hidden md:block mb-8">
          <div className="bg-card rounded-xl p-6 border border-border">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h1 className="text-xl font-bold text-foreground">Post a Task</h1>
                <p className="text-xs text-muted-foreground mt-0.5">Complete all steps to post your task</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => currentStep > 1 ? handleBack() : navigate(-1)}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </div>

            {/* Desktop Progress Steps */}
            <div className="flex items-center">
              {steps.map((step, index) => <div key={step.id} className="flex items-center flex-1">
                  <div className="flex items-center gap-2">
                    <div className={cn("w-8 h-8 rounded-full flex items-center justify-center font-semibold text-xs transition-colors", currentStep >= step.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                      {currentStep > step.id ? <CheckCircle2 className="h-4 w-4" /> : step.id}
                    </div>
                    <span className={cn("text-xs font-medium whitespace-nowrap", currentStep >= step.id ? "text-primary" : "text-muted-foreground")}>
                      {step.label}
                    </span>
                  </div>
                  {index < steps.length - 1 && <div className={cn("flex-1 h-0.5 mx-3 rounded transition-colors", currentStep > step.id ? "bg-primary" : "bg-muted")} />}
                </div>)}
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div>
          <div className="mb-6">
            <h2 className="text-xl md:text-2xl font-bold mb-2">
              {steps[currentStep - 1]?.name === "category" && "Choose category"}
              {steps[currentStep - 1]?.name === "subcategory" && "Select service"}
              {steps[currentStep - 1]?.name === "details" && (isTemplateMode ? "Review your task" : "Task details")}
              {steps[currentStep - 1]?.name === "budget" && (isTemplateMode ? "Set your budget" : "Your budget")}
              {steps[currentStep - 1]?.name === "location" && "Location & timing"}
            </h2>
            <p className="text-sm md:text-base text-muted-foreground">
              {steps[currentStep - 1]?.name === "category" && "What type of help do you need?"}
              {steps[currentStep - 1]?.name === "subcategory" && "Find the exact service you're looking for"}
              {steps[currentStep - 1]?.name === "details" && (isTemplateMode ? "Review and adjust the pre-filled details" : "Tell us what needs to be done")}
              {steps[currentStep - 1]?.name === "budget" && (isTemplateMode ? "Set a competitive budget for your task" : "What's your budget for this task?")}
              {steps[currentStep - 1]?.name === "location" && "When and where do you need it done?"}
            </p>
          </div>

          {/* Category Selection */}
          {steps[currentStep - 1]?.name === "category" && <div className="pb-6 md:pb-0">
              {loadingCategories ? <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {[1, 2, 3, 4, 5, 6].map(i => <Card key={i} className="p-5 animate-pulse border-0 shadow-none bg-muted/30">
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 bg-muted rounded-xl" />
                        <div className="h-4 bg-muted rounded flex-1" />
                      </div>
                    </Card>)}
                </div> : <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {categories?.map((category, idx) => {
              const IconComponent = getCategoryIcon(category.icon);
              const isSelected = selectedCategoryId === category.id;
              const colorSet = categoryColors[idx % categoryColors.length];
              return <div key={category.id} className={cn("p-3 border rounded-xl bg-card cursor-pointer transition-colors", isSelected ? "border-primary" : "border-border hover:border-primary/50")} onClick={() => handleCategorySelect(category.id)}>
                        <div className="flex items-center gap-3">
                          <div className={cn("w-9 h-9 rounded-full flex items-center justify-center", colorSet.bg)}>
                            <IconComponent className={cn("h-4 w-4", colorSet.text)} />
                          </div>
                          <h3 className={cn("text-sm font-medium flex-1", isSelected && "text-primary")}>
                            {category.name}
                          </h3>
                          {isSelected && <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />}
                        </div>
                      </div>;
            })}
                </div>}
            </div>}

          {/* Service/Subcategory Selection */}
          {steps[currentStep - 1]?.name === "subcategory" && <div className="space-y-4 pb-6 md:pb-0">
              

              {selectedCategory && (() => {
            const IconComponent = getCategoryIcon(selectedCategory.icon);
            return <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-primary/10 to-primary/5 rounded-2xl border border-primary/20">
                      <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center shadow-sm">
                        <IconComponent className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1">
                        <span className="text-xs text-muted-foreground">Selected category</span>
                        <h3 className="text-sm font-semibold text-foreground">{selectedCategory.name}</h3>
                      </div>
                      <CheckCircle2 className="h-5 w-5 text-primary" />
                    </div>;
          })()}

              {loadingSubcategories ? <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[1, 2, 3, 4].map(i => <div key={i} className="p-4 animate-pulse rounded-xl bg-card border border-border">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 bg-muted rounded-full" />
                        <div className="flex-1">
                          <div className="h-4 bg-muted rounded w-2/3 mb-1.5" />
                          <div className="h-3 bg-muted rounded w-full" />
                        </div>
                      </div>
                    </div>)}
                </div> : <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(searchTerm ? searchResults : subcategories)?.map((subcategory, index) => {
              const isSelected = form.watch("subcategoryId") === subcategory.id;
              const colorVariants = [
                { bg: "bg-blue-100 dark:bg-blue-900/30", text: "text-blue-600 dark:text-blue-400" },
                { bg: "bg-emerald-100 dark:bg-emerald-900/30", text: "text-emerald-600 dark:text-emerald-400" },
                { bg: "bg-amber-100 dark:bg-amber-900/30", text: "text-amber-600 dark:text-amber-400" },
                { bg: "bg-purple-100 dark:bg-purple-900/30", text: "text-purple-600 dark:text-purple-400" },
                { bg: "bg-rose-100 dark:bg-rose-900/30", text: "text-rose-600 dark:text-rose-400" },
                { bg: "bg-cyan-100 dark:bg-cyan-900/30", text: "text-cyan-600 dark:text-cyan-400" },
              ];
              const colorStyle = colorVariants[index % colorVariants.length];
              return <div key={subcategory.id} className={cn("p-3 rounded-xl bg-card cursor-pointer transition-all", isSelected ? "border border-primary shadow-sm" : "border border-border hover:border-primary/50 hover:shadow-sm")} onClick={() => handleSubcategorySelect(subcategory.id, subcategory.slug)}>
                        <div className="flex items-center gap-3">
                          <div className={cn("w-9 h-9 rounded-full flex items-center justify-center shrink-0", isSelected ? "bg-primary/20" : colorStyle.bg)}>
                            <Layers className={cn("h-4 w-4", isSelected ? "text-primary" : colorStyle.text)} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className={cn("font-medium text-sm", isSelected && "text-primary")}>
                              {subcategory.name}
                            </h3>
                            {subcategory.description && <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{subcategory.description}</p>}
                          </div>
                          {isSelected && <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />}
                          {subcategory.regulated && !isSelected && <Badge variant="secondary" className="text-[10px] shrink-0">
                              Regulated
                            </Badge>}
                        </div>
                      </div>;
            })}
                </div>}
            </div>}

          {/* Task Details */}
          {steps[currentStep - 1]?.name === "details" && <div className="space-y-4 pb-6 md:pb-0">
              {/* Scoping Questions as Guidelines */}
              {selectedSubcategory?.scoping_questions && selectedSubcategory.scoping_questions.length > 0 && <div className="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 rounded-xl">
                  <div className="flex items-start gap-3">
                    <div className="w-7 h-7 rounded-full bg-amber-100 dark:bg-amber-800/30 flex items-center justify-center shrink-0">
                      <Lightbulb className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-xs font-semibold mb-1.5">Include these details</h3>
                      <ul className="space-y-1 text-xs text-muted-foreground">
                        {selectedSubcategory.scoping_questions.map((question, index) => <li key={index} className="flex items-start gap-1.5">
                            <span className="text-amber-600 dark:text-amber-400 mt-0.5 shrink-0">•</span>
                            <span className="flex-1">{question}</span>
                          </li>)}
                      </ul>
                    </div>
                  </div>
                </div>}

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title" className="text-sm font-medium">
                    Task Title <span className="text-destructive">*</span>
                  </Label>
                  <Input id="title" placeholder={selectedSubcategory ? `e.g., ${selectedSubcategory.name} needed` : "Brief title for your task"} {...form.register("title")} className="h-11 text-sm border-2 focus-visible:ring-offset-0" autoComplete="off" />
                  {form.formState.errors.title && <p className="text-xs text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {form.formState.errors.title.message}
                    </p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description" className="text-sm font-medium">
                    Task Description <span className="text-destructive">*</span>
                  </Label>
                  <Textarea id="description" placeholder="What needs to be done? What materials are needed? Any specific requirements?" rows={6} {...form.register("description")} className="text-sm border-2 focus-visible:ring-offset-0 resize-none" autoComplete="off" />
                  {form.formState.errors.description && <p className="text-xs text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {form.formState.errors.description.message}
                    </p>}
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">{form.watch("description").length} / 2000 characters</span>
                    <span className={cn("font-medium", form.watch("description").length >= 30 ? "text-success" : "text-muted-foreground")}>
                      {form.watch("description").length >= 30 ? "✓ Good" : "Add more details"}
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  <Label className="text-sm font-medium flex items-center gap-2">
                    <ImageIcon className="h-4 w-4" />
                    Add photos (Optional)
                  </Label>
                  <input ref={fileInputRef} type="file" multiple accept="image/*" onChange={handlePhotoUpload} className="hidden" />

                  {uploadedPhotos.length > 0 && <div className="grid grid-cols-3 gap-2">
                      {uploadedPhotos.map((photo, index) => <div key={index} className="relative aspect-square rounded-lg overflow-hidden group">
                          <img src={photo} alt={`Upload ${index + 1}`} className="w-full h-full object-cover" />
                          <Button variant="destructive" size="icon" className="absolute top-1.5 right-1.5 h-6 w-6 rounded-full opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleRemovePhoto(photo)} type="button">
                            <X className="h-3 w-3" />
                          </Button>
                        </div>)}
                    </div>}

                  <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} disabled={isUploading || uploadedPhotos.length >= 4} className="w-full h-11 border-2 border-dashed text-sm rounded-xl">
                    {isUploading ? <>
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary border-t-transparent mr-2" />
                        Uploading...
                      </> : <>
                        <Upload className="h-4 w-4 mr-2" />
                        {uploadedPhotos.length > 0 ? `Add more (${uploadedPhotos.length}/4)` : "Upload photos"}
                      </>}
                  </Button>
                  <p className="text-xs text-muted-foreground text-center">
                    Photos help taskers understand your task better
                  </p>
                </div>
              </div>
            </div>}

          {/* Budget */}
          {steps[currentStep - 1]?.name === "budget" && <div className="space-y-4 pb-6 md:pb-0">
              {/* Price Hints */}
              {priceHint && <div className="p-3 bg-card border border-border rounded-xl">
                  <div className="flex items-start gap-3">
                    <div className="w-7 h-7 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                      <TrendingUp className="h-3.5 w-3.5 text-accent" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-xs font-semibold mb-1.5">Market Price Guide</h3>
                      <div className="space-y-1 text-xs text-muted-foreground">
                        {priceHint.fixed_min && priceHint.fixed_max && <p>
                            <strong className="text-foreground">Fixed:</strong> R{priceHint.fixed_min.toLocaleString()} - R
                            {priceHint.fixed_max.toLocaleString()}
                          </p>}
                        {priceHint.hourly_min && priceHint.hourly_max && <p>
                            <strong className="text-foreground">Hourly:</strong> R{priceHint.hourly_min} - R{priceHint.hourly_max}/hr
                          </p>}
                        {priceHint.notes && <p className="text-muted-foreground mt-1">{priceHint.notes}</p>}
                      </div>
                    </div>
                  </div>
                </div>}

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <Button type="button" variant={form.watch("budgetType") === "fixed" ? "default" : "outline"} className="h-11 text-sm font-medium rounded-xl" onClick={() => form.setValue("budgetType", "fixed")}>
                    <DollarSign className="h-4 w-4 mr-2" />
                    Fixed Price
                  </Button>
                  <Button type="button" variant={form.watch("budgetType") === "hourly" ? "default" : "outline"} className="h-11 text-sm font-medium rounded-xl" onClick={() => form.setValue("budgetType", "hourly")}>
                    <Clock className="h-4 w-4 mr-2" />
                    Hourly Rate
                  </Button>
                </div>

                {form.watch("budgetType") === "fixed" ? <div className="space-y-3">
                    <div className="space-y-2">
                      <Label htmlFor="min-budget" className="text-sm font-medium">
                        Minimum Budget (R) <span className="text-destructive">*</span>
                      </Label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                          R
                        </span>
                        <Input id="min-budget" type="number" placeholder="2000" {...form.register("minBudget")} className="h-11 pl-8 text-sm border-2 focus-visible:ring-offset-0" autoComplete="off" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="max-budget" className="text-sm font-medium">
                        Maximum Budget (R) <span className="text-destructive">*</span>
                      </Label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                          R
                        </span>
                        <Input id="max-budget" type="number" placeholder="3500" {...form.register("maxBudget")} className="h-11 pl-8 text-sm border-2 focus-visible:ring-offset-0" autoComplete="off" />
                      </div>
                    </div>
                  </div> : <div className="space-y-3">
                    <div className="space-y-2">
                      <Label htmlFor="hourly-rate" className="text-sm font-medium">
                        Hourly Rate (R) <span className="text-destructive">*</span>
                      </Label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                          R
                        </span>
                        <Input id="hourly-rate" type="number" placeholder="350" {...form.register("hourlyRate")} className="h-11 pl-8 text-sm border-2 focus-visible:ring-offset-0" autoComplete="off" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="estimated-hours" className="text-sm font-medium">
                        Estimated Hours <span className="text-destructive">*</span>
                      </Label>
                      <Input id="estimated-hours" type="number" placeholder="8" {...form.register("estimatedHours")} className="h-11 text-sm border-2 focus-visible:ring-offset-0" autoComplete="off" />
                    </div>
                    {form.watch("hourlyRate") && form.watch("estimatedHours") && <div className="p-3 bg-success/5 border-2 border-success/20 rounded-lg">
                        <p className="text-sm font-medium">
                          Estimated Total:{" "}
                          <span className="text-base font-bold">
                            R
                            {(parseFloat(form.watch("hourlyRate") || "0") * parseFloat(form.watch("estimatedHours") || "0")).toLocaleString()}
                          </span>
                        </p>
                      </div>}
                  </div>}
                {form.formState.errors.minBudget && <p className="text-xs text-destructive flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {form.formState.errors.minBudget.message}
                  </p>}

                <div className="p-3 bg-card border border-border rounded-xl">
                  <p className="text-xs flex items-center gap-2">
                    <Lightbulb className="h-3.5 w-3.5 text-primary shrink-0" />
                    <span>
                      <strong>No platform fees!</strong> Your budget goes directly to the tasker.
                    </span>
                  </p>
                </div>
              </div>
            </div>}

          {/* Location & Date */}
          {steps[currentStep - 1]?.name === "location" && <div className="space-y-4 pb-6 md:pb-0">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">
                    Where do you need this done? <span className="text-destructive">*</span>
                  </Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Button type="button" variant={form.watch("locationType") === "in-person" ? "default" : "outline"} className="h-11 text-sm font-medium rounded-xl" onClick={() => form.setValue("locationType", "in-person")}>
                      <MapPin className="h-4 w-4 mr-2" />
                      In-Person
                    </Button>
                    <Button type="button" variant={form.watch("locationType") === "remote" ? "default" : "outline"} className="h-11 text-sm font-medium rounded-xl" onClick={() => form.setValue("locationType", "remote")}>
                      Remote
                    </Button>
                  </div>
                </div>

                {form.watch("locationType") === "in-person" && <div className="space-y-2">
                    <Label htmlFor="location" className="text-sm font-medium">
                      Task Location <span className="text-destructive">*</span>
                    </Label>
                    <LocationAutocomplete 
                      value={form.watch("location") || ""} 
                      onChange={value => form.setValue("location", value)} 
                      onSelect={(selection) => {
                        form.setValue("location", selection.display_name);
                        setLocationCoords({ lat: selection.lat, lng: selection.lng });
                      }}
                      placeholder="Enter suburb or address" 
                    />
                    {form.formState.errors.location && <p className="text-xs text-destructive flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        {form.formState.errors.location.message}
                      </p>}
                  </div>}

                <div className="space-y-2">
                  <Label className="text-sm font-medium">
                    When do you need this done? <span className="text-destructive">*</span>
                  </Label>
                  <div className="flex flex-col gap-2">
                    <Button type="button" variant={form.watch("dateOption") === "flexible" ? "default" : "outline"} className="justify-start h-11 text-sm rounded-xl" onClick={() => form.setValue("dateOption", "flexible")}>
                      <Clock className="h-4 w-4 mr-3" />
                      I'm flexible
                    </Button>
                    <Button type="button" variant={form.watch("dateOption") === "on-date" ? "default" : "outline"} className="justify-start h-11 text-sm rounded-xl" onClick={() => form.setValue("dateOption", "on-date")}>
                      <CalendarIcon className="h-4 w-4 mr-3" />
                      On a specific date
                    </Button>
                    <Button type="button" variant={form.watch("dateOption") === "before-date" ? "default" : "outline"} className="justify-start h-11 text-sm rounded-xl" onClick={() => form.setValue("dateOption", "before-date")}>
                      <CalendarIcon className="h-4 w-4 mr-3" />
                      Before a specific date
                    </Button>
                  </div>
                </div>

                {(form.watch("dateOption") === "on-date" || form.watch("dateOption") === "before-date") && <div className="space-y-2">
                    <Label className="text-sm font-medium">Select Date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className={cn("w-full h-11 justify-start text-left font-normal border-2 text-sm rounded-xl", !form.watch("specificDate") && "text-muted-foreground")}>
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {form.watch("specificDate") ? format(new Date(form.watch("specificDate")), "PPP") : "Pick a date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar mode="single" selected={form.watch("specificDate") ? new Date(form.watch("specificDate")) : undefined} onSelect={date => form.setValue("specificDate", date?.toISOString() || "")} disabled={date => date < new Date()} initialFocus className="pointer-events-auto" />
                      </PopoverContent>
                    </Popover>
                  </div>}

                <div className="flex items-center gap-3 p-4 rounded-xl bg-card border border-border min-h-[60px]">
                  <Checkbox id="has-preferred-time" checked={form.watch("hasPreferredTime")} onCheckedChange={checked => form.setValue("hasPreferredTime", checked as boolean)} className="h-4 w-4" />
                  <Label htmlFor="has-preferred-time" className="cursor-pointer text-xs font-medium flex-1">
                    I have a preferred time
                  </Label>
                </div>

                {form.watch("hasPreferredTime") && <div className="space-y-2">
                    <Label htmlFor="preferred-time" className="text-sm font-medium">
                      Preferred Time
                    </Label>
                    <Input id="preferred-time" type="time" {...form.register("preferredTime")} className="h-11 text-sm border-2 focus-visible:ring-offset-0" />
                  </div>}

                <div className="flex items-center gap-3 p-4 rounded-xl bg-card border border-warning/30 min-h-[60px]">
                  <Checkbox id="is-urgent" checked={form.watch("isUrgent")} onCheckedChange={checked => form.setValue("isUrgent", checked as boolean)} className="h-4 w-4" />
                  <Label htmlFor="is-urgent" className="cursor-pointer flex-1">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-3.5 w-3.5 text-warning shrink-0" />
                      <span className="text-xs font-medium">Mark as urgent</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5">Get faster responses from taskers</p>
                  </Label>
                </div>
              </div>
            </div>}
        </div>
      </div>

      {/* Fixed Bottom Navigation for Mobile */}
      <div className={cn(
        "md:hidden fixed bottom-0 left-0 right-0 bg-card border-t rounded-t-2xl shadow-elevated z-50 px-4 py-2.5 safe-area-inset-bottom transition-transform duration-300",
        isBottomBarVisible ? "translate-y-0" : "translate-y-full"
      )}>
        <div className="max-w-4xl mx-auto">
          <div className="flex gap-3">
            {currentStep > 1 && <Button type="button" variant="outline" onClick={handleBack} disabled={isSubmitting} className="flex-1 h-11 font-semibold rounded-xl">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>}
            <Button onClick={handleNext} disabled={isSubmitting} className="flex-1 h-11 font-semibold shadow-glow rounded-xl">
              {isSubmitting ? <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary-foreground border-t-transparent mr-2" />
                  Posting...
                </> : currentStep === steps.length ? <>
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Post Task
                </> : <>
                  Continue
                  <ArrowLeft className="ml-2 h-4 w-4 rotate-180" />
                </>}
            </Button>
          </div>
          <p className="text-[10px] text-muted-foreground text-center flex items-center justify-center gap-1 mt-1.5">
            <Shield className="h-3 w-3 flex-shrink-0 text-success" />
            <span>Free to post • Only pay when you accept an offer</span>
          </p>
        </div>
      </div>

      {/* Desktop Navigation */}
      <div className="hidden md:block max-w-4xl mx-auto px-6 py-6">
        <div className="flex flex-col items-end gap-2">
          <div className="flex justify-end gap-3">
            {currentStep > 1 && <Button type="button" variant="outline" onClick={handleBack} disabled={isSubmitting} className="h-11 px-6 rounded-full">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>}
            <Button onClick={handleNext} disabled={isSubmitting} className="h-11 px-8 shadow-soft rounded-full">
              {isSubmitting ? <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary-foreground border-t-transparent mr-2" />
                  Posting...
                </> : currentStep === steps.length ? <>
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Post Task
                </> : <>
                  Continue
                  <ArrowLeft className="ml-2 h-4 w-4 rotate-180" />
                </>}
            </Button>
          </div>
          <p className="text-[10px] text-muted-foreground flex items-center gap-1">
            <Shield className="h-3 w-3 flex-shrink-0 text-success" />
            <span>Free to post • Only pay when you accept an offer</span>
          </p>
        </div>
      </div>
    </div>;
};
export default PostTask;
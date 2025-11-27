import { BottomNav } from "@/components/BottomNav";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LucideIcon } from "lucide-react";
import { 
  Wrench, Paintbrush, Truck, Zap, 
  Droplet, Sparkles, Hammer,
  Package, Camera, Book,
  Laptop, Trees
} from "lucide-react";

interface TaskTemplate {
  id: string;
  title: string;
  icon: LucideIcon;
  category: string;
  subcategorySlug: string;
  description: string;
  estimatedBudget: string;
  minBudget: string;
  maxBudget: string;
}

const allTemplates: TaskTemplate[] = [
  {
    id: "handyman",
    title: "General Handyman Services",
    icon: Wrench,
    category: "Handyman & Home Maintenance",
    subcategorySlug: "handyman-odd-jobs",
    description: "I need help with small repairs and fixes around my home. This includes fixing loose handles, mounting items, minor adjustments, and general handyman work.",
    estimatedBudget: "R300 - R800",
    minBudget: "300",
    maxBudget: "800"
  },
  {
    id: "painting",
    title: "Interior Painting Project",
    icon: Paintbrush,
    category: "Painting, Waterproofing & Roofing",
    subcategorySlug: "interior-exterior-paint",
    description: "I need professional painting services for interior walls, ceilings, or rooms. This includes surface preparation, priming, and quality painting work.",
    estimatedBudget: "R1,500 - R5,000",
    minBudget: "1500",
    maxBudget: "5000"
  },
  {
    id: "moving",
    title: "Moving & Furniture Help",
    icon: Truck,
    category: "Moving, Removal & Delivery",
    subcategorySlug: "man-with-bakkie",
    description: "I need assistance with moving furniture and items. This includes loading, transportation, and unloading. Heavy lifting and careful handling required.",
    estimatedBudget: "R500 - R2,000",
    minBudget: "500",
    maxBudget: "2000"
  },
  {
    id: "cleaning",
    title: "House Cleaning Service",
    icon: Sparkles,
    category: "Cleaning & Housekeeping",
    subcategorySlug: "standard-deep-clean",
    description: "I need thorough house cleaning services. This includes dusting, vacuuming, mopping, bathroom cleaning, kitchen cleaning, and general tidying.",
    estimatedBudget: "R400 - R1,200",
    minBudget: "400",
    maxBudget: "1200"
  },
  {
    id: "electrical",
    title: "Electrical Work & Repairs",
    icon: Zap,
    category: "Electrical & Lighting (RSA)",
    subcategorySlug: "electrical-fault-finding",
    description: "I need qualified electrical services including fixture installation, outlet repairs, switch replacement, or fixing electrical issues. Safety and compliance required.",
    estimatedBudget: "R500 - R2,500",
    minBudget: "500",
    maxBudget: "2500"
  },
  {
    id: "plumbing",
    title: "Plumbing Repair Services",
    icon: Droplet,
    category: "Plumbing & Water (RSA)",
    subcategorySlug: "plumbing-leaks-repairs",
    description: "I need professional plumbing services to fix leaks, install fixtures, repair pipes, or address plumbing issues. Quick response and quality work needed.",
    estimatedBudget: "R600 - R2,000",
    minBudget: "600",
    maxBudget: "2000"
  },
  {
    id: "carpentry",
    title: "Carpentry & Woodwork",
    icon: Hammer,
    category: "Carpentry & Joinery",
    subcategorySlug: "general-carpentry",
    description: "I need skilled carpentry services for custom furniture, repairs, or installations. Quality craftsmanship and attention to detail required.",
    estimatedBudget: "R800 - R3,000",
    minBudget: "800",
    maxBudget: "3000"
  },
  {
    id: "gardening",
    title: "Garden Maintenance",
    icon: Trees,
    category: "Garden & Landscaping",
    subcategorySlug: "garden-maintenance",
    description: "I need regular garden maintenance including lawn mowing, hedge trimming, weeding, and general garden upkeep.",
    estimatedBudget: "R300 - R1,000",
    minBudget: "300",
    maxBudget: "1000"
  },
  {
    id: "delivery",
    title: "Delivery & Collection",
    icon: Package,
    category: "Moving, Removal & Delivery",
    subcategorySlug: "courier-delivery",
    description: "I need reliable delivery or collection services for items. This includes pickup from one location and delivery to another.",
    estimatedBudget: "R200 - R800",
    minBudget: "200",
    maxBudget: "800"
  },
  {
    id: "photography",
    title: "Event Photography",
    icon: Camera,
    category: "Photography & Videography",
    subcategorySlug: "event-photography",
    description: "I need professional photography services for an event. This includes taking high-quality photos and basic editing.",
    estimatedBudget: "R1,500 - R5,000",
    minBudget: "1500",
    maxBudget: "5000"
  },
  {
    id: "tutoring",
    title: "Academic Tutoring",
    icon: Book,
    category: "Education & Tutoring",
    subcategorySlug: "academic-tutoring",
    description: "I need qualified tutoring services for academic subjects. Patient, knowledgeable tutor who can explain concepts clearly.",
    estimatedBudget: "R200 - R600",
    minBudget: "200",
    maxBudget: "600"
  },
  {
    id: "tech-support",
    title: "Tech Support & Setup",
    icon: Laptop,
    category: "IT & Tech Support",
    subcategorySlug: "computer-repair",
    description: "I need help with computer setup, troubleshooting, or technical issues. This includes hardware and software support.",
    estimatedBudget: "R400 - R1,500",
    minBudget: "400",
    maxBudget: "1500"
  }
];

const AllTemplates = () => {
  const navigate = useNavigate();

  const handleTemplateClick = (template: TaskTemplate) => {
    navigate('/post-task', { 
      state: { 
        templateTitle: template.title,
        templateCategory: template.category,
        templateSubcategorySlug: template.subcategorySlug,
        templateDescription: template.description,
        templateMinBudget: template.minBudget,
        templateMaxBudget: template.maxBudget
      } 
    });
  };

  const handleBack = () => {
    navigate(-1);
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Sticky Back Navigation Bar */}
      <div className="bg-primary backdrop-blur-sm border-b border-primary-foreground/20 sticky top-0 left-0 right-0 z-50">
        <div className="flex items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleBack}
              className="shrink-0 h-9 w-9 text-primary-foreground hover:bg-primary-foreground/10"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-lg font-semibold text-primary-foreground">All Task Templates</h1>
          </div>
        </div>
      </div>
      
      <main className="container mx-auto px-4 py-6">
        <div className="mb-6">
          <p className="text-muted-foreground">Choose a template to quickly post your task</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {allTemplates.map((template) => {
            const Icon = template.icon;
            return (
              <div
                key={template.id}
                className="border rounded-xl p-4 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer group"
                onClick={() => handleTemplateClick(template)}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                    <Icon className="text-primary h-5 w-5" />
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <h3 className="font-semibold mb-1">{template.title}</h3>
                <p className="text-xs text-muted-foreground mb-2 line-clamp-2">{template.description}</p>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{template.category}</span>
                  <span className="font-semibold text-primary">{template.estimatedBudget}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-8 text-center">
          <Button 
            variant="outline" 
            size="lg"
            onClick={() => navigate('/post-task')}
          >
            Create Custom Task
          </Button>
        </div>
      </main>

      <BottomNav />
    </div>
  );
};

export default AllTemplates;

import { BottomNav } from "@/components/BottomNav";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCategoryIcon } from "@/lib/iconMapping";
import { useTaskTemplates, type TaskTemplate } from "@/hooks/useTaskTemplates";
import { Alert, AlertDescription } from "@/components/ui/alert";


const AllTemplates = () => {
  const navigate = useNavigate();
  const { data: templates, isLoading, error } = useTaskTemplates();

  const handleTemplateClick = (template: TaskTemplate) => {
    const categoryName = template.subcategory?.category?.name || '';
    const estimatedBudget = `R${template.min_budget.toLocaleString()} - R${template.max_budget.toLocaleString()}`;
    
    navigate('/post-task', { 
      state: { 
        templateTitle: template.title,
        templateCategory: categoryName,
        templateSubcategorySlug: template.subcategory_slug,
        templateDescription: template.description,
        templateMinBudget: template.min_budget.toString(),
        templateMaxBudget: template.max_budget.toString()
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

        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}

        {error && (
          <Alert variant="destructive">
            <AlertDescription>
              Failed to load templates. Please try again later.
            </AlertDescription>
          </Alert>
        )}

        {templates && templates.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {templates.map((template) => {
              const Icon = getCategoryIcon(template.icon_name);
              const categoryName = template.subcategory?.category?.name || '';
              const estimatedBudget = `R${template.min_budget.toLocaleString()} - R${template.max_budget.toLocaleString()}`;
              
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
                    <span className="text-muted-foreground">{categoryName}</span>
                    <span className="font-semibold text-primary">{estimatedBudget}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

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

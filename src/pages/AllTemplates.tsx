import { BottomNav } from "@/components/BottomNav";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Loader2, Search, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { getCategoryIcon } from "@/lib/iconMapping";
import { useTaskTemplates, type TaskTemplate } from "@/hooks/useTaskTemplates";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useState } from "react";

const categoryColors = [
  { bg: "bg-blue-100 dark:bg-blue-900/30", text: "text-blue-600 dark:text-blue-400" },
  { bg: "bg-green-100 dark:bg-green-900/30", text: "text-green-600 dark:text-green-400" },
  { bg: "bg-purple-100 dark:bg-purple-900/30", text: "text-purple-600 dark:text-purple-400" },
  { bg: "bg-orange-100 dark:bg-orange-900/30", text: "text-orange-600 dark:text-orange-400" },
  { bg: "bg-pink-100 dark:bg-pink-900/30", text: "text-pink-600 dark:text-pink-400" },
  { bg: "bg-cyan-100 dark:bg-cyan-900/30", text: "text-cyan-600 dark:text-cyan-400" },
  { bg: "bg-amber-100 dark:bg-amber-900/30", text: "text-amber-600 dark:text-amber-400" },
  { bg: "bg-indigo-100 dark:bg-indigo-900/30", text: "text-indigo-600 dark:text-indigo-400" },
  { bg: "bg-rose-100 dark:bg-rose-900/30", text: "text-rose-600 dark:text-rose-400" },
  { bg: "bg-teal-100 dark:bg-teal-900/30", text: "text-teal-600 dark:text-teal-400" },
  { bg: "bg-lime-100 dark:bg-lime-900/30", text: "text-lime-600 dark:text-lime-400" },
  { bg: "bg-violet-100 dark:bg-violet-900/30", text: "text-violet-600 dark:text-violet-400" },
];

const AllTemplates = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const {
    data: templates,
    isLoading,
    error
  } = useTaskTemplates();

  const filteredTemplates = templates?.filter(template => {
    if (!searchTerm) return true;
    const searchLower = searchTerm.toLowerCase();
    return (
      template.title.toLowerCase().includes(searchLower) ||
      template.description.toLowerCase().includes(searchLower) ||
      template.service_subcategories?.service_categories?.name?.toLowerCase().includes(searchLower)
    );
  });

  const handleTemplateClick = (template: TaskTemplate) => {
    const categoryName = template.service_subcategories?.service_categories?.name || '';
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

  const getColorForIndex = (index: number) => {
    return categoryColors[index % categoryColors.length];
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="bg-primary text-primary-foreground sticky top-0 left-0 right-0 z-50">
        <div className="flex items-center gap-3 p-4">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={handleBack} 
            className="shrink-0 h-9 w-9 text-primary-foreground hover:bg-primary-foreground/20"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-lg font-semibold">Task Templates</h1>
            <p className="text-xs text-primary-foreground/70">Choose a template to quickly post your task</p>
          </div>
        </div>
      </div>
      
      <main className="container mx-auto px-4 py-6 space-y-6">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search templates..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 bg-card"
          />
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}

        {/* Error State */}
        {error && (
          <Alert variant="destructive">
            <AlertDescription>
              Failed to load templates. Please try again later.
            </AlertDescription>
          </Alert>
        )}

        {/* Templates Grid */}
        {filteredTemplates && filteredTemplates.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTemplates.map((template, index) => {
              const Icon = getCategoryIcon(template.icon_name);
              const categoryName = template.service_subcategories?.service_categories?.name || '';
              const estimatedBudget = `R${template.min_budget.toLocaleString()} - R${template.max_budget.toLocaleString()}`;
              const colors = getColorForIndex(index);

              return (
                <Card
                  key={template.id}
                  className="p-4 hover:shadow-md hover:border-primary/50 transition-all cursor-pointer group bg-card rounded-xl"
                  onClick={() => handleTemplateClick(template)}
                >
                  <div className="flex items-start gap-3">
                    {/* Icon with colored background */}
                    <div className={`p-2.5 rounded-xl ${colors.bg} shrink-0`}>
                      <Icon className={`h-5 w-5 ${colors.text}`} />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm leading-tight mb-1 line-clamp-2">
                        {template.title}
                      </h3>
                      <p className="text-xs text-muted-foreground mb-2 line-clamp-2">
                        {template.description}
                      </p>
                      
                      {/* Category & Budget Row */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-muted-foreground truncate">
                          {categoryName}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-xs font-semibold text-primary">
                            {estimatedBudget}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Empty State */}
        {filteredTemplates && filteredTemplates.length === 0 && !isLoading && (
          <div className="text-center py-12">
            <div className="mx-auto w-12 h-12 rounded-xl bg-muted flex items-center justify-center mb-3">
              <FileText className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground text-sm">
              {searchTerm ? "No templates found matching your search" : "No templates available"}
            </p>
          </div>
        )}

        {/* Custom Task Button */}
        <div className="pt-4 border-t">
          <Button 
            variant="outline" 
            className="w-full" 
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

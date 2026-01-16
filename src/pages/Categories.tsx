import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useServiceCategories } from "@/hooks/useServiceCategories";
import { getCategoryIcon } from "@/lib/iconMapping";
import { Skeleton } from "@/components/ui/skeleton";
import { BottomNav } from "@/components/BottomNav";
import { Button } from "@/components/ui/button";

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

const Categories = () => {
  const navigate = useNavigate();
  const { data: categories, isLoading } = useServiceCategories();

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-primary text-primary-foreground px-4 py-3">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigate(-1)}
            className="h-10 w-10 border-primary-foreground/30 bg-primary/20 text-primary-foreground hover:bg-primary/40"
          >
            <ArrowLeft className="h-6 w-6" />
          </Button>
          <h1 className="text-lg font-bold">All Categories</h1>
        </div>
      </div>

      {/* Categories Grid */}
      <div className="px-3 md:px-6 py-4 grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 md:gap-3">
        {isLoading ? (
          Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="h-[100px] border border-border rounded-xl bg-card flex flex-col items-center justify-center gap-2 p-2">
              <Skeleton className="w-8 h-8 rounded-full" />
              <Skeleton className="h-3 w-16" />
            </div>
          ))
        ) : categories && categories.length > 0 ? (
          categories.map((cat, idx) => {
            const Icon = getCategoryIcon(cat.icon);
            const colorSet = categoryColors[idx % categoryColors.length];
            return (
              <button
                key={cat.id}
                onClick={() => navigate('/discover', { state: { filterCategoryId: cat.id, filterCategoryName: cat.name } })}
                className="h-[100px] border border-border rounded-xl bg-card flex flex-col items-center justify-center gap-2 p-2 hover:border-primary/50 transition-colors"
              >
                <div className={`w-8 h-8 rounded-full ${colorSet.bg} flex items-center justify-center`}>
                  <Icon className={`w-4 h-4 ${colorSet.text}`} />
                </div>
                <span className="text-[9px] font-medium text-foreground text-center line-clamp-2 leading-tight">{cat.name}</span>
              </button>
            );
          })
        ) : (
          <div className="col-span-full text-center text-muted-foreground py-8">
            No categories available
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
};

export default Categories;

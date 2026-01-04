import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { Search, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface Category {
  id: number;
  name: string;
  slug: string;
}

interface CategoryMultiSelectProps {
  categories: Category[];
  selectedCategories: string[];
  onApply: (categories: string[]) => void;
  className?: string;
}

export const CategoryMultiSelect = ({
  categories,
  selectedCategories,
  onApply,
  className,
}: CategoryMultiSelectProps) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [tempSelected, setTempSelected] = useState<string[]>(selectedCategories);
  const isMobile = useIsMobile();

  // Filter categories based on search
  const filteredCategories = useMemo(() => {
    if (!search) return categories;
    return categories.filter((cat) =>
      cat.name.toLowerCase().includes(search.toLowerCase())
    );
  }, [categories, search]);

  const handleToggle = (slug: string) => {
    setTempSelected((prev) =>
      prev.includes(slug)
        ? prev.filter((s) => s !== slug)
        : [...prev, slug]
    );
  };

  const handleClearAll = () => {
    setTempSelected([]);
    onApply([]);
    setSearch("");
    setOpen(false);
  };

  const handleCancel = () => {
    setTempSelected(selectedCategories);
    setSearch("");
    setOpen(false);
  };

  const handleApply = () => {
    onApply(tempSelected);
    setSearch("");
    setOpen(false);
  };

  const displayText = useMemo(() => {
    if (selectedCategories.length === 0) return "Category";
    if (selectedCategories.length === 1) {
      const cat = categories.find((c) => c.slug === selectedCategories[0]);
      return cat?.name || "Category";
    }
    return `${selectedCategories.length} categories`;
  }, [selectedCategories, categories]);

  const contentView = (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b flex-shrink-0">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase">
            All Categories
          </h3>
          <Button
            variant="link"
            size="sm"
            onClick={handleClearAll}
            className="h-auto p-0 text-primary"
          >
            Clear all
          </Button>
        </div>
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search categories"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Categories List */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filteredCategories.map((category) => (
            <div
              key={category.id}
              className="flex items-center space-x-2 cursor-pointer hover:bg-muted/50 rounded p-2 -m-2"
              onClick={() => handleToggle(category.slug)}
            >
              <Checkbox
                id={category.id.toString()}
                checked={tempSelected.includes(category.slug)}
                onCheckedChange={() => handleToggle(category.slug)}
              />
              <label
                htmlFor={category.id.toString()}
                className="text-sm font-normal cursor-pointer flex-1"
              >
                {category.name}
              </label>
            </div>
          ))}
        </div>
        {filteredCategories.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            No categories found
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t flex items-center justify-between gap-3 flex-shrink-0">
        <Button
          variant="ghost"
          onClick={handleCancel}
          className="text-primary"
        >
          Cancel
        </Button>
        <Button onClick={handleApply} className="px-8">
          Apply
        </Button>
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button
            variant="outline"
            className={cn("w-full justify-between", className)}
            role="combobox"
            aria-expanded={open}
          >
            <span className="truncate text-left">{displayText}</span>
            <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </SheetTrigger>
        <SheetContent side="bottom" className="h-screen h-[100dvh] max-h-screen max-h-[100dvh] z-[100] flex flex-col p-0">
          <SheetHeader className="flex-shrink-0 p-6 pb-4">
            <SheetTitle className="text-xl">Categories</SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-hidden flex flex-col">
            {contentView}
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={className}
          role="combobox"
          aria-expanded={open}
        >
          <span className="truncate">{displayText}</span>
          <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[calc(100vw-2rem)] sm:w-[600px] max-w-[600px] p-0 z-[100] max-h-[85vh]" align="start">
        <div className="h-full max-h-[500px] sm:h-[500px]">{contentView}</div>
      </PopoverContent>
    </Popover>
  );
};

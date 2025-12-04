import { User, Users, X, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CompletedTaskForRebook {
  id: string;
  title: string;
  category_slug: string | null;
  location: string | null;
  budget: number;
  tasker: {
    id: string;
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
  } | null;
}

interface BookAgainSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: CompletedTaskForRebook | null;
  onRebookSameTasker: () => void;
  onPostSimilarTask: () => void;
}

export function BookAgainSheet({
  open,
  onOpenChange,
  task,
  onRebookSameTasker,
  onPostSimilarTask,
}: BookAgainSheetProps) {
  if (!open || !task) return null;

  const taskerName = task.tasker?.first_name || "the same tasker";

  return (
    <div className="fixed inset-0 z-50 bg-background flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <h1 className="text-xl font-semibold text-foreground">Book Again</h1>
        <button
          onClick={() => onOpenChange(false)}
          className="p-2 rounded-full hover:bg-muted transition-colors"
        >
          <X className="w-5 h-5 text-muted-foreground" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col p-6 max-w-lg mx-auto w-full">
        {/* Task Summary Card */}
        <div className="bg-muted/30 rounded-xl p-5 mb-8">
          <h2 className="font-semibold text-foreground text-lg line-clamp-2 mb-3">
            {task.title}
          </h2>
          {task.tasker && (
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full overflow-hidden border border-border bg-muted flex-shrink-0">
                {task.tasker.avatar_url ? (
                  <img
                    src={task.tasker.avatar_url}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-sm font-semibold text-muted-foreground">
                    {task.tasker.first_name?.charAt(0) || "?"}
                  </div>
                )}
              </div>
              <span className="text-sm text-muted-foreground">
                Previously completed by{" "}
                <span className="text-foreground font-medium">
                  {task.tasker.first_name}
                </span>
              </span>
            </div>
          )}
          <div className="text-lg font-semibold text-primary">
            R{task.budget.toLocaleString()}
          </div>
        </div>

        {/* Options */}
        <div className="space-y-4">
          <p className="text-muted-foreground text-sm mb-2">
            How would you like to proceed?
          </p>

          {task.tasker && (
            <button
              onClick={onRebookSameTasker}
              className="w-full bg-card border border-border rounded-xl p-5 text-left hover:border-primary/50 hover:shadow-md transition-all group"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <User className="w-6 h-6 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-foreground mb-1">
                    Book {taskerName} Again
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    They'll be notified first and invited to bid on your task
                  </p>
                </div>
                <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors flex-shrink-0 mt-1" />
              </div>
            </button>
          )}

          <button
            onClick={onPostSimilarTask}
            className="w-full bg-card border border-border rounded-xl p-5 text-left hover:border-primary/50 hover:shadow-md transition-all group"
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                <Users className="w-6 h-6 text-muted-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-foreground mb-1">
                  Post Similar Task
                </h3>
                <p className="text-sm text-muted-foreground">
                  Open to all taskers – get multiple bids
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors flex-shrink-0 mt-1" />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}

import { User, Users, ArrowLeft, ArrowRight, Sparkles, RotateCcw } from "lucide-react";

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
      <div className="flex items-center gap-3 p-4 border-b border-border">
        <button
          onClick={() => onOpenChange(false)}
          className="p-2 rounded-full hover:bg-muted transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-emerald-500 flex items-center justify-center">
            <RotateCcw className="w-4 h-4 text-white" />
          </div>
          <h1 className="text-xl font-semibold text-foreground">Book Again</h1>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col p-6 max-w-lg mx-auto w-full">
        {/* Task Summary Card */}
        <div className="bg-gradient-to-br from-primary/5 to-emerald-500/5 border border-primary/20 rounded-xl p-5 mb-8">
          <div className="flex items-start gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <h2 className="font-semibold text-foreground text-lg line-clamp-2 pt-2">
              {task.title}
            </h2>
          </div>
          {task.tasker && (
            <div className="flex items-center gap-3 mb-3 ml-13">
              <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-primary/30 bg-muted flex-shrink-0">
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
          <div className="text-lg font-semibold text-primary ml-13">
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
              className="w-full bg-card border border-border rounded-xl p-5 text-left hover:border-primary/50 hover:shadow-lg transition-all group"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                  <User className="w-6 h-6 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-foreground mb-1">
                    Book {taskerName} Again
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    They'll be notified first and invited to bid on your task
                  </p>
                </div>
                <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all flex-shrink-0 mt-1" />
              </div>
            </button>
          )}

          <button
            onClick={onPostSimilarTask}
            className="w-full bg-card border border-border rounded-xl p-5 text-left hover:border-cyan-500/50 hover:shadow-lg transition-all group"
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                <Users className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-foreground mb-1">
                  Post Similar Task
                </h3>
                <p className="text-sm text-muted-foreground">
                  Open to all taskers – get multiple bids
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-cyan-500 group-hover:translate-x-1 transition-all flex-shrink-0 mt-1" />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}

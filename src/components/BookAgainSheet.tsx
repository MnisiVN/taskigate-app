import { User, Users, X } from "lucide-react";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerClose,
} from "@/components/ui/drawer";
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
  if (!task) return null;

  const taskerName = task.tasker?.first_name || "the same tasker";

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="px-4 pb-8">
        <DrawerHeader className="relative">
          <DrawerTitle className="text-center text-lg font-semibold">
            Book Again
          </DrawerTitle>
          <DrawerClose asChild>
            <button className="absolute right-0 top-0 p-2 rounded-full hover:bg-muted">
              <X className="w-5 h-5 text-muted-foreground" />
            </button>
          </DrawerClose>
        </DrawerHeader>

        {/* Task Summary */}
        <div className="bg-muted/50 rounded-xl p-4 mb-4">
          <h3 className="font-semibold text-foreground line-clamp-2 mb-2">
            {task.title}
          </h3>
          {task.tasker && (
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-full overflow-hidden border border-border bg-muted">
                {task.tasker.avatar_url ? (
                  <img
                    src={task.tasker.avatar_url}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs font-semibold text-muted-foreground">
                    {task.tasker.first_name?.charAt(0) || "?"}
                  </div>
                )}
              </div>
              <span className="text-sm text-muted-foreground">
                Completed by {task.tasker.first_name}
              </span>
            </div>
          )}
          <div className="text-sm font-semibold text-success">
            R{task.budget}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-3">
          {task.tasker && (
            <Button
              onClick={onRebookSameTasker}
              className="w-full h-14 text-left justify-start gap-3"
              variant="default"
            >
              <div className="w-10 h-10 rounded-full bg-primary-foreground/20 flex items-center justify-center">
                <User className="w-5 h-5" />
              </div>
              <div className="flex flex-col items-start">
                <span className="font-semibold">Book {taskerName} Again</span>
                <span className="text-xs opacity-80">
                  They'll be notified to bid first
                </span>
              </div>
            </Button>
          )}

          <Button
            onClick={onPostSimilarTask}
            variant="outline"
            className="w-full h-14 text-left justify-start gap-3"
          >
            <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
              <Users className="w-5 h-5 text-muted-foreground" />
            </div>
            <div className="flex flex-col items-start">
              <span className="font-semibold text-foreground">
                Post Similar Task
              </span>
              <span className="text-xs text-muted-foreground">
                Open to all taskers
              </span>
            </div>
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

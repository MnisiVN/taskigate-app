import { ArrowLeft, FileText, LayoutTemplate, Clock, Zap, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

const PostTaskOptions = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-primary text-primary-foreground px-4 py-3">
        <div className="flex items-center gap-3 max-w-lg mx-auto">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigate(-1)}
            className="h-10 w-10 border-primary-foreground/30 bg-primary/20 text-primary-foreground hover:bg-primary/40"
          >
            <ArrowLeft className="h-6 w-6" />
          </Button>
          <h1 className="text-lg font-bold">Post a Task</h1>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 px-4 py-6 max-w-lg mx-auto w-full">
        <p className="text-muted-foreground text-sm mb-6">Choose how you'd like to start</p>

        {/* Option Cards */}
        <div className="space-y-3">
          {/* Custom Task Option */}
          <button
            onClick={() => navigate("/post-task")}
            className="w-full text-left"
          >
            <div className="rounded-xl border border-border bg-card p-4 hover:border-primary/50 transition-colors">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <FileText className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-foreground">Custom Task</h3>
                  <p className="text-xs text-muted-foreground">Build from scratch</p>
                </div>
                <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                  <Clock className="w-3 h-3" />
                  ~5 min
                </div>
              </div>
            </div>
          </button>

          {/* Template Option */}
          <button
            onClick={() => navigate("/all-templates")}
            className="w-full text-left"
          >
            <div className="rounded-xl border border-border bg-card p-4 hover:border-blue-500/50 transition-colors">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center flex-shrink-0">
                  <LayoutTemplate className="w-5 h-5 text-blue-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-foreground">Use Template</h3>
                    <span className="px-1.5 py-0.5 bg-blue-500/10 rounded text-[9px] font-medium text-blue-600 dark:text-blue-400">Popular</span>
                  </div>
                  <p className="text-xs text-muted-foreground">50+ pre-made templates</p>
                </div>
                <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                  <Clock className="w-3 h-3" />
                  ~2 min
                </div>
              </div>
            </div>
          </button>
        </div>

        {/* Tip */}
        <p className="mt-6 text-xs text-muted-foreground text-center">
          💡 Templates include guided questions for better descriptions
        </p>
      </div>
    </div>
  );
};

export default PostTaskOptions;

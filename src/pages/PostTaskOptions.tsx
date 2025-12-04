import { ArrowLeft, FileText, LayoutTemplate, Sparkles, Clock, Zap } from "lucide-react";
import { useNavigate } from "react-router-dom";

const PostTaskOptions = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border px-4 py-3">
        <div className="flex items-center gap-3 max-w-lg mx-auto">
          <button
            onClick={() => navigate(-1)}
            className="p-2 -ml-2 rounded-full hover:bg-muted transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-lg font-bold text-foreground">Post a Task</h1>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 px-4 py-8 max-w-lg mx-auto w-full">
        {/* Hero Section */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-lg shadow-primary/20">
            <Sparkles className="w-8 h-8 text-primary-foreground" />
          </div>
          <h2 className="text-2xl font-bold text-foreground mb-2">How would you like to start?</h2>
          <p className="text-muted-foreground text-sm">Choose the option that works best for you</p>
        </div>

        {/* Option Cards */}
        <div className="space-y-4">
          {/* Custom Task Option */}
          <button
            onClick={() => navigate("/post-task")}
            className="w-full text-left group"
          >
            <div className="relative overflow-hidden rounded-2xl border-2 border-border bg-card p-6 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300">
              {/* Decorative gradient */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-primary/10 to-transparent rounded-bl-full" />
              
              <div className="relative flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform duration-300">
                  <FileText className="w-6 h-6 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-bold text-foreground mb-1 group-hover:text-primary transition-colors">
                    Custom Task
                  </h3>
                  <p className="text-sm text-muted-foreground mb-3">
                    Build your task from scratch with complete flexibility
                  </p>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5 text-amber-500" />
                      Full control
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      ~5 min
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </button>

          {/* Template Option */}
          <button
            onClick={() => navigate("/all-templates")}
            className="w-full text-left group"
          >
            <div className="relative overflow-hidden rounded-2xl border-2 border-border bg-card p-6 hover:border-blue-500/50 hover:shadow-lg hover:shadow-blue-500/5 transition-all duration-300">
              {/* Decorative gradient */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-blue-500/10 to-transparent rounded-bl-full" />
              
              {/* Popular badge */}
              <div className="absolute top-4 right-4 px-2 py-0.5 bg-blue-500/10 border border-blue-500/20 rounded-full">
                <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wide">Popular</span>
              </div>
              
              <div className="relative flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform duration-300">
                  <LayoutTemplate className="w-6 h-6 text-blue-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-bold text-foreground mb-1 group-hover:text-blue-500 transition-colors">
                    Use a Template
                  </h3>
                  <p className="text-sm text-muted-foreground mb-3">
                    Start with pre-made templates for common tasks
                  </p>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-blue-500" />
                      50+ templates
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      ~2 min
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </button>
        </div>

        {/* Tip Section */}
        <div className="mt-8 p-4 rounded-xl bg-muted/30 border border-border">
          <p className="text-sm text-muted-foreground text-center">
            <span className="inline-block mr-1">💡</span>
            <span className="font-medium text-foreground">Pro tip:</span> Templates include guided questions to help you describe your task better
          </p>
        </div>
      </div>
    </div>
  );
};

export default PostTaskOptions;

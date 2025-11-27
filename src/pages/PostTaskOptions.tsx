import { ArrowLeft, FileText, Wand2, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const PostTaskOptions = () => {
  const navigate = useNavigate();

  const options = [
    {
      id: "custom",
      icon: FileText,
      title: "Post Custom Task",
      description: "Create a task from scratch with your own details",
      bgColor: "bg-gradient-to-br from-primary/10 to-primary/5",
      iconColor: "text-primary",
      route: "/post-task"
    },
    {
      id: "template",
      icon: Wand2,
      title: "Use Template",
      description: "Quick setup with pre-made task templates",
      bgColor: "bg-gradient-to-br from-blue-500/10 to-blue-500/5",
      iconColor: "text-blue-500",
      route: "/post-task?template=true"
    }
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col w-full sm:max-w-[375px] md:max-w-3xl sm:mx-auto">
      {/* Header */}
      <div className="bg-primary-solid px-3 md:px-6 py-3 rounded-b-xl border-b border-border">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center active:scale-95 transition-transform"
          >
            <ArrowLeft className="w-5 h-5 text-primary-foreground" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-primary-foreground">Post a Task</h1>
            <p className="text-xs text-primary-foreground/80">Choose how you'd like to start</p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 px-3 md:px-6 py-6 space-y-4">
        {options.map((option) => (
          <Card
            key={option.id}
            onClick={() => navigate(option.route)}
            className={`${option.bgColor} border-border hover:border-primary/50 transition-all cursor-pointer group active:scale-[0.98]`}
          >
            <div className="p-5 flex items-center gap-4">
              {/* Icon */}
              <div className="w-14 h-14 rounded-2xl bg-background/50 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                <option.icon className={`w-7 h-7 ${option.iconColor}`} />
              </div>

              {/* Text Content */}
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-bold text-foreground mb-1">
                  {option.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-snug">
                  {option.description}
                </p>
              </div>

              {/* Arrow */}
              <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all flex-shrink-0" />
            </div>
          </Card>
        ))}
      </div>

      {/* Helper Text */}
      <div className="px-3 md:px-6 pb-6">
        <div className="bg-muted/50 rounded-xl p-4 border border-border">
          <p className="text-sm text-muted-foreground text-center">
            💡 <span className="font-semibold">Tip:</span> Templates help you post tasks faster with guided questions
          </p>
        </div>
      </div>
    </div>
  );
};

export default PostTaskOptions;

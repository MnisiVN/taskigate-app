import { cn } from "@/lib/utils";

interface TaskSectionProps {
  title: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const TaskSection = ({
  title,
  icon,
  badge,
  children,
  className,
}: TaskSectionProps) => {
  return (
    <div className={cn("bg-white dark:bg-card lg:rounded-2xl", className)}>
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3">
        {icon && <span className="text-primary">{icon}</span>}
        <span className="font-semibold text-foreground">{title}</span>
        {badge}
      </div>
      
      {/* Content */}
      <div className="px-4 pb-4">{children}</div>
    </div>
  );
};

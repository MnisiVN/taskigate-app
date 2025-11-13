import { Plus, Briefcase, DollarSign, Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface ActionItem {
  icon: React.ElementType;
  label: string;
  gradient: string;
  onClick?: () => void;
}

const actions: ActionItem[] = [
  {
    icon: Plus,
    label: "Post a Task",
    gradient: "gradient-primary",
  },
  {
    icon: Briefcase,
    label: "My Tasks",
    gradient: "gradient-mint",
  },
  {
    icon: DollarSign,
    label: "Payments",
    gradient: "gradient-coral",
  },
  {
    icon: Star,
    label: "Reviews",
    gradient: "bg-gradient-to-br from-amber-300 to-orange-400",
  },
];

export const QuickActions = () => {
  return (
    <div className="grid grid-cols-2 gap-4">
      {actions.map((action) => {
        const Icon = action.icon;
        return (
          <button
            key={action.label}
            onClick={action.onClick}
            className={cn(
              "p-6 rounded-3xl shadow-card text-white transition-smooth hover:shadow-elevated hover:scale-105",
              action.gradient
            )}
          >
            <Icon className="w-8 h-8 mb-3" />
            <span className="font-semibold text-sm">{action.label}</span>
          </button>
        );
      })}
    </div>
  );
};

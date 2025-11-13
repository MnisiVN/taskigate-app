import { PlusCircle, ClipboardList, CreditCard, Star } from "lucide-react";

interface ActionItem {
  icon: React.ElementType;
  label: string;
  description: string;
}

const actions: ActionItem[] = [
  {
    icon: PlusCircle,
    label: "Post a Task",
    description: "Describe what you need",
  },
  {
    icon: ClipboardList,
    label: "My Tasks",
    description: "Track progress",
  },
  {
    icon: CreditCard,
    label: "Payments (Escrow)",
    description: "Manage funds",
  },
  {
    icon: Star,
    label: "Reviews",
    description: "Your experiences",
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
            className="bg-card rounded-[28px] shadow-card border border-border p-5 flex items-center gap-4 transition-smooth hover:shadow-elevated hover:scale-105 min-h-[96px] text-left"
          >
            <div className="w-6 h-6 flex-shrink-0 flex items-center justify-center">
              <Icon className="w-6 h-6 text-foreground" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-lg text-foreground leading-tight mb-1">
                {action.label}
              </h3>
              <p className="text-sm text-muted-foreground">
                {action.description}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
};

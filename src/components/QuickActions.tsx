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
    <div className="space-y-3">
      <h2 className="text-base font-bold text-foreground">Quick Actions</h2>
      <div className="grid grid-cols-2 gap-2">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.label}
              className="bg-primary/5 rounded-2xl border border-primary/10 p-3 flex items-center gap-2 transition-all duration-200 hover:bg-primary/10 hover:border-primary/20 active:scale-[0.98] min-h-[70px] text-left"
            >
              <div className="w-5 h-5 flex-shrink-0 flex items-center justify-center">
                <Icon className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-xs text-foreground leading-tight mb-0.5">
                  {action.label}
                </h3>
                <p className="text-[10px] text-muted-foreground">
                  {action.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

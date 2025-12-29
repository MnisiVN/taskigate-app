import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-2xl border px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-border bg-secondary text-secondary-foreground",
        primary: "border-primary bg-primary text-primary-foreground",
        secondary: "border-border bg-secondary text-secondary-foreground",
        success: "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        warning: "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400",
        destructive: "border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400",
        accent: "border-accent bg-accent text-accent-foreground",
        outline: "border-border bg-transparent text-muted-foreground",
        // Semantic status variants
        info: "border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400",
        active: "border-indigo-500/20 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
        pending: "border-orange-500/20 bg-orange-500/10 text-orange-600 dark:text-orange-400",
        issue: "border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400",
        resolved: "border-teal-500/20 bg-teal-500/10 text-teal-600 dark:text-teal-400",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };

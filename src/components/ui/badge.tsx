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
        success: "border-success/20 bg-success/10 text-success",
        warning: "border-warning/20 bg-warning/10 text-warning-foreground",
        destructive: "border-destructive bg-destructive text-destructive-foreground",
        accent: "border-accent bg-accent text-accent-foreground",
        outline: "border-border bg-transparent text-muted-foreground",
        // Semantic status variants
        info: "border-primary/20 bg-primary/10 text-primary",
        active: "border-primary/30 bg-primary/15 text-primary",
        pending: "border-warning/30 bg-warning/15 text-warning-foreground",
        issue: "border-destructive/20 bg-destructive/10 text-destructive",
        resolved: "border-success/30 bg-success/15 text-success",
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

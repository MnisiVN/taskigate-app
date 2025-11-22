import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { User, Eye } from "lucide-react";

interface TaskDescriptionCardProps {
  description: string;
}

export const TaskDescriptionCard = ({ description }: TaskDescriptionCardProps) => {
  return (
    <div>
      <h2 className="text-sm md:text-base font-semibold text-foreground mb-3">Task Description</h2>
      
      <p className="text-muted-foreground text-xs md:text-sm leading-relaxed whitespace-pre-wrap">
        {description}
      </p>
    </div>
  );
};

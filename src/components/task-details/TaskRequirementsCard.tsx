import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2 } from "lucide-react";

interface TaskRequirementsCardProps {
  requirements: string[];
}

export const TaskRequirementsCard = ({ requirements }: TaskRequirementsCardProps) => {
  if (!requirements || requirements.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Requirements</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {requirements.map((requirement, index) => (
            <div key={index} className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
              <span className="text-foreground text-sm leading-relaxed">{requirement}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

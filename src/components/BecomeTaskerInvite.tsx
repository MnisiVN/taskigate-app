import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Users, CheckCircle, DollarSign, Calendar } from "lucide-react";
import { useNavigate } from "react-router-dom";

export const BecomeTaskerInvite = () => {
  const navigate = useNavigate();

  return (
    <Card className="border-primary/20 bg-card">
      <div className="p-4 space-y-3">
        {/* Header */}
        <div className="flex items-start gap-3">
          <div className="p-2 bg-primary/10 rounded-lg shrink-0">
            <Users className="h-4 w-4 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-semibold mb-1">Become a Tasker</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Start bidding on tasks and earn on your own schedule
            </p>
          </div>
        </div>

        {/* Benefits */}
        <div className="flex items-center gap-4 py-2 px-3 bg-muted/30 rounded-lg">
          <div className="flex items-center gap-1.5 text-xs">
            <CheckCircle className="h-3.5 w-3.5 text-primary" />
            <span className="text-muted-foreground">Fair competition</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            <DollarSign className="h-3.5 w-3.5 text-primary" />
            <span className="text-muted-foreground">Set your rates</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            <Calendar className="h-3.5 w-3.5 text-primary" />
            <span className="text-muted-foreground">Flexible hours</span>
          </div>
        </div>

        {/* CTA */}
        <Button 
          size="sm"
          className="w-full"
          onClick={() => navigate('/profile')}
        >
          Apply Now
        </Button>
      </div>
    </Card>
  );
};
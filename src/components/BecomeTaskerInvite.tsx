import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Users, CheckCircle, DollarSign, Calendar } from "lucide-react";
import { useNavigate } from "react-router-dom";

export const BecomeTaskerInvite = () => {
  const navigate = useNavigate();

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-primary/5 via-transparent to-primary/10 overflow-hidden">
      <div className="p-4 space-y-4">
        {/* Header */}
        <div>
          <h3 className="text-base font-semibold mb-1">Become a Tasker</h3>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Start bidding on tasks and earn on your own schedule
          </p>
        </div>

        {/* Benefits */}
        <div className="flex flex-wrap gap-2">
          <div className="flex items-center gap-1.5 text-xs bg-background/60 backdrop-blur-sm py-1.5 px-2.5 rounded-full border border-border/50">
            <CheckCircle className="h-3.5 w-3.5 text-primary" />
            <span className="text-foreground/80">Fair competition</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs bg-background/60 backdrop-blur-sm py-1.5 px-2.5 rounded-full border border-border/50">
            <DollarSign className="h-3.5 w-3.5 text-primary" />
            <span className="text-foreground/80">Set your rates</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs bg-background/60 backdrop-blur-sm py-1.5 px-2.5 rounded-full border border-border/50">
            <Calendar className="h-3.5 w-3.5 text-primary" />
            <span className="text-foreground/80">Flexible hours</span>
          </div>
        </div>

        {/* CTA + Icon */}
        <div className="flex items-center gap-3">
          <Button 
            size="sm"
            className="flex-1"
            onClick={() => navigate('/profile')}
          >
            Apply Now
          </Button>
          <div className="p-2.5 bg-primary/10 rounded-xl border border-primary/20">
            <Users className="h-5 w-5 text-primary" />
          </div>
        </div>
      </div>
    </Card>
  );
};
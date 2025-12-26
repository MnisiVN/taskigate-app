import { Button } from "./ui/button";
import { Wallet, Calendar, Star, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
export const BecomeTaskerInvite = () => {
  const navigate = useNavigate();
  return <div className="bg-card rounded-2xl border border-border overflow-hidden">
      {/* Header with gradient accent */}
      <div className="relative px-5 pt-5 pb-4">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-emerald-500 to-amber-500" />
        
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-foreground">Become a Tasker</h3>
            <p className="text-sm text-muted-foreground mt-0.5">
              Join 500+ skilled professionals
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1 px-2 py-1 bg-amber-500/10 rounded-full">
              <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
              <span className="text-amber-700 dark:text-amber-400 font-medium">4.8 avg</span>
            </span>
          </div>
        </div>
      </div>

      {/* Benefits row */}
      

      {/* CTA section */}
      <div className="px-5 pb-5">
        <Button className="w-full group" onClick={() => navigate('/profile')}>
          Start Earning Today
          <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Button>
      </div>
    </div>;
};
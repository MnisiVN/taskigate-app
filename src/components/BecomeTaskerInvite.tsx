import { Button } from "./ui/button";
import { Briefcase, TrendingUp, Shield, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

export const BecomeTaskerInvite = () => {
  const navigate = useNavigate();

  return (
    <div className="relative">
      {/* Main card with gradient border effect */}
      <div className="relative p-[1px] rounded-2xl bg-gradient-to-r from-primary via-primary/60 to-primary overflow-hidden">
        <div className="bg-card rounded-2xl p-5">
          {/* Top row - Title and CTA */}
          <div className="flex items-center justify-between gap-4 mb-5">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-lg">
                <Briefcase className="h-6 w-6 text-primary-foreground" />
              </div>
              <div>
                <h3 className="font-bold text-foreground">Join Our Tasker Network</h3>
                <p className="text-sm text-muted-foreground">Earn money doing what you love</p>
              </div>
            </div>
            <Button 
              size="sm"
              className="shrink-0 hidden sm:flex"
              onClick={() => navigate('/profile')}
            >
              Get Started
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </div>

          {/* Feature pills */}
          <div className="flex flex-wrap gap-2 mb-5">
            <div className="inline-flex items-center gap-2 px-3 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
              <div className="h-6 w-6 rounded-full bg-emerald-500/20 flex items-center justify-center">
                <TrendingUp className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">Competitive earnings</span>
            </div>
            <div className="inline-flex items-center gap-2 px-3 py-2 bg-blue-500/10 border border-blue-500/20 rounded-full">
              <div className="h-6 w-6 rounded-full bg-blue-500/20 flex items-center justify-center">
                <Shield className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              </div>
              <span className="text-xs font-medium text-blue-700 dark:text-blue-300">Secure payments</span>
            </div>
          </div>

          {/* Bottom banner */}
          <div className="flex items-center justify-between p-3 bg-gradient-to-r from-primary/10 to-primary/5 rounded-xl border border-primary/10">
            <div className="flex items-center gap-3">
              <div className="flex -space-x-2">
                {[1, 2, 3].map((i) => (
                  <div 
                    key={i} 
                    className="h-8 w-8 rounded-full bg-gradient-to-br from-muted to-muted-foreground/20 border-2 border-card flex items-center justify-center"
                  >
                    <span className="text-[10px] font-bold text-muted-foreground">T{i}</span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">500+ taskers</span> already earning
              </p>
            </div>
            <Button 
              size="sm"
              className="sm:hidden"
              onClick={() => navigate('/profile')}
            >
              Join
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

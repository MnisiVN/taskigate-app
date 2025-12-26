import { Button } from "./ui/button";
import { Users, Sparkles, DollarSign, Clock, ArrowRight, Star } from "lucide-react";
import { useNavigate } from "react-router-dom";

export const BecomeTaskerInvite = () => {
  const navigate = useNavigate();

  const benefits = [
    { icon: DollarSign, label: "Set your own rates", color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
    { icon: Clock, label: "Flexible schedule", color: "bg-blue-500/10 text-blue-600 dark:text-blue-400" },
    { icon: Star, label: "Build your reputation", color: "bg-amber-500/10 text-amber-600 dark:text-amber-400" },
  ];

  return (
    <div className="relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/10" />
      <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl" />
      <div className="absolute bottom-0 left-0 w-24 h-24 bg-primary/5 rounded-full blur-2xl" />
      
      <div className="relative space-y-5">
        {/* Header with icon */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="p-3 bg-gradient-to-br from-primary to-primary/80 rounded-2xl shadow-lg shadow-primary/20">
              <Users className="h-6 w-6 text-primary-foreground" />
            </div>
            <div className="absolute -top-1 -right-1 p-1 bg-amber-400 rounded-full">
              <Sparkles className="h-3 w-3 text-amber-900" />
            </div>
          </div>
          <div>
            <h3 className="text-lg font-bold text-foreground">Become a Tasker</h3>
            <p className="text-sm text-muted-foreground">
              Turn your skills into income
            </p>
          </div>
        </div>

        {/* Benefits grid */}
        <div className="grid grid-cols-3 gap-2">
          {benefits.map((benefit, index) => (
            <div 
              key={index}
              className="flex flex-col items-center gap-2 p-3 rounded-xl bg-card border border-border/50 hover:border-primary/30 transition-colors"
            >
              <div className={`p-2 rounded-lg ${benefit.color}`}>
                <benefit.icon className="h-4 w-4" />
              </div>
              <span className="text-[11px] font-medium text-center text-muted-foreground leading-tight">
                {benefit.label}
              </span>
            </div>
          ))}
        </div>

        {/* Stats highlight */}
        <div className="flex items-center justify-center gap-6 py-3 px-4 bg-muted/40 rounded-xl border border-border/30">
          <div className="text-center">
            <p className="text-lg font-bold text-foreground">500+</p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Active Taskers</p>
          </div>
          <div className="w-px h-8 bg-border" />
          <div className="text-center">
            <p className="text-lg font-bold text-foreground">R50k+</p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Earned Weekly</p>
          </div>
          <div className="w-px h-8 bg-border" />
          <div className="text-center">
            <p className="text-lg font-bold text-foreground">4.8★</p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Avg Rating</p>
          </div>
        </div>

        {/* CTA Button */}
        <Button 
          className="w-full h-12 text-base font-semibold group bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary shadow-lg shadow-primary/20"
          onClick={() => navigate('/profile')}
        >
          Start Earning Today
          <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Button>

        {/* Trust note */}
        <p className="text-center text-[11px] text-muted-foreground">
          Free to join • No commitments • Start earning immediately
        </p>
      </div>
    </div>
  );
};

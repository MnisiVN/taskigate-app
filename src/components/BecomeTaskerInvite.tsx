import { Button } from "./ui/button";
import { Sparkles, Heart, Clock, Wallet, Star, Zap } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

export const BecomeTaskerInvite = () => {
  const navigate = useNavigate();

  const benefits = [
    { icon: Wallet, label: "Set your rates", color: "text-emerald-500", bg: "bg-emerald-500/15" },
    { icon: Clock, label: "Flexible hours", color: "text-blue-500", bg: "bg-blue-500/15" },
    { icon: Heart, label: "Do what you love", color: "text-rose-500", bg: "bg-rose-500/15" },
  ];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/5 via-emerald-500/5 to-amber-500/5 border border-primary/20"
    >
      {/* Decorative elements */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-amber-400/20 to-transparent rounded-full blur-2xl" />
      <div className="absolute bottom-0 left-0 w-24 h-24 bg-gradient-to-tr from-primary/20 to-transparent rounded-full blur-2xl" />
      
      {/* Content */}
      <div className="relative p-5">
        {/* Header with fun emoji and sparkle */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-primary to-emerald-500 flex items-center justify-center shadow-lg shadow-primary/25">
                <Zap className="h-6 w-6 text-white" />
              </div>
              <motion.div 
                animate={{ rotate: [0, 15, -15, 0], scale: [1, 1.2, 1] }}
                transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-amber-400 flex items-center justify-center"
              >
                <Sparkles className="h-3 w-3 text-amber-900" />
              </motion.div>
            </div>
            <div>
              <h3 className="text-lg font-bold text-foreground">Become a Tasker!</h3>
              <p className="text-sm text-muted-foreground">Turn your skills into income ✨</p>
            </div>
          </div>
        </div>

        {/* Stats pill */}
        <div className="flex items-center gap-2 mb-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-card rounded-full border border-border shadow-sm">
            <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
            <span className="text-xs font-semibold text-foreground">4.8</span>
            <span className="text-xs text-muted-foreground">avg rating</span>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-card rounded-full border border-border shadow-sm">
            <span className="text-xs font-semibold text-foreground">500+</span>
            <span className="text-xs text-muted-foreground">pros</span>
          </div>
        </div>

        {/* Benefits as cute pills */}
        <div className="flex flex-wrap gap-2 mb-5">
          {benefits.map((benefit, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.1 }}
              className="flex items-center gap-2 px-3 py-2 bg-card rounded-xl border border-border shadow-sm"
            >
              <div className={`h-7 w-7 rounded-lg ${benefit.bg} flex items-center justify-center`}>
                <benefit.icon className={`h-3.5 w-3.5 ${benefit.color}`} />
              </div>
              <span className="text-xs font-medium text-foreground">{benefit.label}</span>
            </motion.div>
          ))}
        </div>

        {/* CTA Button */}
        <Button 
          className="w-full bg-gradient-to-r from-primary to-emerald-500 hover:from-primary/90 hover:to-emerald-500/90 shadow-lg shadow-primary/20 group"
          onClick={() => navigate('/profile')}
        >
          <span className="mr-2">🚀</span>
          Start Earning Today
        </Button>
      </div>
    </motion.div>
  );
};

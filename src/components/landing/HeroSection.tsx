import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Shield, Star, CheckCircle, Users, Briefcase, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { usePlatformStats } from "@/hooks/usePlatformStats";

// Illustrated character components
const TaskerCharacter = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 120 160" fill="none" xmlns="http://www.w3.org/2000/svg">
    {/* Body */}
    <ellipse cx="60" cy="130" rx="35" ry="25" fill="hsl(var(--primary))" />
    {/* Head */}
    <circle cx="60" cy="55" r="35" fill="#FFD3B5" />
    {/* Hair */}
    <path d="M30 45c0-20 15-35 30-35s30 15 30 35c0 5-2 10-5 15-5-15-15-20-25-20s-20 5-25 20c-3-5-5-10-5-15z" fill="#4A3728" />
    {/* Eyes */}
    <circle cx="48" cy="55" r="4" fill="#333" />
    <circle cx="72" cy="55" r="4" fill="#333" />
    <circle cx="49" cy="54" r="1.5" fill="white" />
    <circle cx="73" cy="54" r="1.5" fill="white" />
    {/* Smile */}
    <path d="M50 70 Q60 80 70 70" stroke="#333" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    {/* Tool */}
    <rect x="90" y="90" width="8" height="35" rx="2" fill="#F59E0B" />
    <rect x="85" y="85" width="18" height="10" rx="2" fill="#F59E0B" />
    {/* Arm holding tool */}
    <ellipse cx="85" cy="110" rx="12" ry="8" fill="hsl(var(--primary))" />
  </svg>
);

const ClientCharacter = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 120 160" fill="none" xmlns="http://www.w3.org/2000/svg">
    {/* Body */}
    <ellipse cx="60" cy="130" rx="35" ry="25" fill="hsl(var(--success))" />
    {/* Head */}
    <circle cx="60" cy="55" r="35" fill="#8B6F5C" />
    {/* Hair */}
    <ellipse cx="60" cy="35" rx="32" ry="20" fill="#1A1A1A" />
    <ellipse cx="35" cy="50" rx="8" ry="15" fill="#1A1A1A" />
    <ellipse cx="85" cy="50" rx="8" ry="15" fill="#1A1A1A" />
    {/* Eyes */}
    <circle cx="48" cy="55" r="4" fill="#333" />
    <circle cx="72" cy="55" r="4" fill="#333" />
    <circle cx="49" cy="54" r="1.5" fill="white" />
    <circle cx="73" cy="54" r="1.5" fill="white" />
    {/* Smile */}
    <path d="M50 70 Q60 78 70 70" stroke="#222" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    {/* Phone */}
    <rect x="75" y="95" width="20" height="35" rx="3" fill="#333" />
    <rect x="77" y="98" width="16" height="26" rx="1" fill="#60A5FA" />
    {/* Arm holding phone */}
    <ellipse cx="80" cy="115" rx="10" ry="7" fill="hsl(var(--success))" />
  </svg>
);

const FloatingShape = ({ className, delay = 0, color }: { className?: string; delay?: number; color: string }) => (
  <motion.div
    className={className}
    animate={{ 
      y: [0, -15, 0],
      rotate: [0, 5, -5, 0]
    }}
    transition={{ 
      duration: 4,
      delay,
      repeat: Infinity,
      ease: "easeInOut"
    }}
    style={{ background: color }}
  />
);

export const HeroSection = () => {
  const { data: stats } = usePlatformStats();

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      const offset = 80;
      const elementPosition = element.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({
        top: elementPosition - offset,
        behavior: "smooth",
      });
    }
  };

  return (
    <section id="hero" className="relative min-h-[90vh] flex items-center overflow-hidden bg-gradient-to-br from-primary/5 via-background to-success/5 pt-20 lg:pt-0">
      {/* Colorful background decorations */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Large gradient orbs */}
        <div className="absolute top-10 right-10 w-[500px] h-[500px] bg-gradient-to-br from-primary/20 to-warning/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-20 left-10 w-[400px] h-[400px] bg-gradient-to-tr from-success/20 to-primary/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/3 w-[300px] h-[300px] bg-gradient-to-r from-warning/15 to-destructive/10 rounded-full blur-3xl" />
        
        {/* Floating geometric shapes */}
        <FloatingShape 
          className="absolute top-20 left-[15%] w-16 h-16 rounded-2xl opacity-60 rotate-12"
          color="hsl(var(--primary) / 0.3)"
          delay={0}
        />
        <FloatingShape 
          className="absolute top-40 right-[20%] w-12 h-12 rounded-full opacity-50"
          color="hsl(var(--success) / 0.4)"
          delay={0.5}
        />
        <FloatingShape 
          className="absolute bottom-32 left-[25%] w-10 h-10 rounded-lg opacity-40 rotate-45"
          color="hsl(var(--warning) / 0.5)"
          delay={1}
        />
        <FloatingShape 
          className="absolute top-60 left-[8%] w-8 h-8 rounded-full opacity-50"
          color="hsl(var(--destructive) / 0.3)"
          delay={1.5}
        />
        <FloatingShape 
          className="absolute bottom-40 right-[15%] w-14 h-14 rounded-2xl opacity-40 -rotate-12"
          color="hsl(var(--primary) / 0.25)"
          delay={2}
        />
        
        {/* Dotted pattern */}
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: 'radial-gradient(circle, hsl(var(--foreground)) 1px, transparent 1px)',
          backgroundSize: '30px 30px'
        }} />
      </div>

      <div className="mx-auto px-4 sm:px-6 lg:px-[15%] pt-24 pb-12 lg:pt-28 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
          {/* Left Column - Content */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="relative z-10 text-center lg:text-left"
          >
            {/* Live badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-success/10 to-primary/10 text-success text-sm font-medium mb-6 border border-success/20 shadow-lg shadow-success/5"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-success" />
              </span>
              <Sparkles className="h-3.5 w-3.5" />
              {stats?.completedTasks || 0}+ tasks completed this month
            </motion.div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl xl:text-5xl font-bold text-foreground leading-[1.1] tracking-tight mb-6">
              <span className="inline-block">
                Post a Task.
              </span>
              <br />
              <span className="inline-block bg-gradient-to-r from-primary via-primary to-success bg-clip-text text-transparent">
                Get Matched.
              </span>
              <br />
              <span className="inline-block">
                Get It Done.
              </span>
            </h1>

            <p className="text-base lg:text-lg text-muted-foreground max-w-xl mx-auto lg:mx-0 mb-8 leading-relaxed">
              Taskigate connects people who need work done with skilled taskers nearby — <span className="text-foreground font-medium">fast</span>, <span className="text-primary font-medium">secure</span>, and <span className="text-success font-medium">fair</span>.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start mb-10">
              <Button size="lg" className="h-14 px-8 text-base font-semibold bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary shadow-lg shadow-primary/25 transition-all hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5" asChild>
                <Link to="/auth?signup=true&role=client">
                  <Briefcase className="mr-2 h-5 w-5" />
                  Post a Task
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="h-14 px-8 text-base font-semibold border-2 hover:bg-success/10 hover:border-success hover:text-success transition-all hover:-translate-y-0.5" asChild>
                <Link to="/auth?signup=true&role=tasker">
                  <Users className="mr-2 h-5 w-5" />
                  Become a Tasker
                </Link>
              </Button>
            </div>

            {/* Trust indicators */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 lg:gap-6">
              <motion.div 
                whileHover={{ scale: 1.05 }}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-primary/5 border border-primary/10"
              >
                <Shield className="h-5 w-5 text-primary" />
                <span className="text-sm font-medium">Escrow Protected</span>
              </motion.div>
              <motion.div 
                whileHover={{ scale: 1.05 }}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-warning/5 border border-warning/10"
              >
                <Star className="h-5 w-5 text-warning fill-warning" />
                <span className="text-sm font-medium">{stats?.averageRating?.toFixed(1) || "4.8"} avg rating</span>
              </motion.div>
              <motion.div 
                whileHover={{ scale: 1.05 }}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-success/5 border border-success/10"
              >
                <CheckCircle className="h-5 w-5 text-success" />
                <span className="text-sm font-medium">ID Verified</span>
              </motion.div>
            </div>
          </motion.div>

          {/* Right Column - Illustrated Visual */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="relative flex items-center justify-center order-last lg:order-none"
          >
            {/* Central illustration container */}
            <div className="relative w-full max-w-md lg:max-w-lg">
              {/* Background circle */}
              <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-success/10 rounded-full blur-2xl scale-110" />
              
              {/* Main card with characters */}
              <motion.div 
                className="relative bg-card/80 backdrop-blur-sm border border-border/50 rounded-3xl shadow-2xl p-8 overflow-hidden"
                whileHover={{ y: -5 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                {/* Decorative gradient */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-primary/20 to-transparent rounded-bl-full" />
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-gradient-to-tr from-success/20 to-transparent rounded-tr-full" />
                
                {/* Characters row */}
                <div className="flex justify-center items-end gap-4 mb-6">
                  <motion.div
                    animate={{ y: [0, -8, 0] }}
                    transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <ClientCharacter className="w-28 h-36" />
                  </motion.div>
                  <motion.div
                    animate={{ y: [0, -8, 0] }}
                    transition={{ duration: 3, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
                  >
                    <TaskerCharacter className="w-28 h-36" />
                  </motion.div>
                </div>

                {/* Connection line */}
                <div className="flex items-center justify-center gap-2 mb-6">
                  <div className="h-1 w-16 rounded-full bg-gradient-to-r from-success to-transparent" />
                  <motion.div
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-success flex items-center justify-center shadow-lg"
                  >
                    <CheckCircle className="h-5 w-5 text-white" />
                  </motion.div>
                  <div className="h-1 w-16 rounded-full bg-gradient-to-l from-primary to-transparent" />
                </div>

                {/* Task preview cards */}
                <div className="space-y-3">
                  {[
                    { title: "Plumbing Repair", budget: "R850", color: "primary" },
                    { title: "Garden Cleanup", budget: "R400", color: "success" },
                    { title: "Electrical Work", budget: "R1,200", color: "warning" },
                  ].map((task, i) => (
                    <motion.div
                      key={task.title}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.6 + i * 0.15 }}
                      className="flex items-center justify-between p-3 bg-muted/50 rounded-xl border border-border/50"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full bg-${task.color}`} style={{ background: `hsl(var(--${task.color}))` }} />
                        <span className="font-medium text-foreground text-sm">{task.title}</span>
                      </div>
                      <span className="font-bold text-primary">{task.budget}</span>
                    </motion.div>
                  ))}
                </div>
              </motion.div>

              {/* Floating notification cards */}
              <motion.div
                initial={{ opacity: 0, scale: 0.8, x: 20 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                transition={{ delay: 1 }}
                className="absolute -top-4 -right-4 bg-card border border-border rounded-2xl p-4 shadow-xl"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-success to-success/60 flex items-center justify-center">
                    <CheckCircle className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground text-sm">Task Completed!</p>
                    <p className="text-xs text-muted-foreground">Payment released ✨</p>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.8, x: -20 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                transition={{ delay: 1.2 }}
                className="absolute -bottom-2 -left-4 bg-card border border-border rounded-2xl p-4 shadow-xl"
              >
                <div className="flex items-center gap-1 mb-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 text-warning fill-warning" />
                  ))}
                </div>
                <p className="text-xs text-muted-foreground italic max-w-[160px]">
                  "Found a great electrician in under an hour!"
                </p>
              </motion.div>

              {/* Escrow badge */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.4 }}
                className="absolute top-8 -left-8 bg-gradient-to-r from-primary to-primary/80 text-primary-foreground rounded-2xl px-4 py-2 shadow-xl flex items-center gap-2"
              >
                <Shield className="h-4 w-4" />
                <span className="text-sm font-semibold">R2,450 Secured</span>
              </motion.div>
            </div>
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.5 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 hidden lg:block"
        >
          <button
            onClick={() => scrollToSection("about")}
            className="flex flex-col items-center gap-2 text-muted-foreground hover:text-primary transition-colors group"
          >
            <span className="text-sm font-medium">Discover more</span>
            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
              className="w-6 h-10 rounded-full border-2 border-current flex justify-center pt-2 group-hover:border-primary"
            >
              <div className="w-1.5 h-1.5 rounded-full bg-current group-hover:bg-primary" />
            </motion.div>
          </button>
        </motion.div>
      </div>
    </section>
  );
};

import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Shield, Star, CheckCircle, Users, Briefcase } from "lucide-react";
import { motion } from "framer-motion";
import { usePlatformStats } from "@/hooks/usePlatformStats";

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
    <section id="hero" className="relative min-h-[90vh] flex items-center overflow-hidden bg-gradient-to-br from-background via-background to-primary/5 pt-20 lg:pt-0">
      {/* Background decorations */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 -right-20 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 -left-20 w-80 h-80 bg-success/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gradient-radial from-primary/5 to-transparent rounded-full" />
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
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
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-success/10 text-success text-sm font-medium mb-6 border border-success/20"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-success" />
              </span>
              {stats?.completedTasks || 0}+ tasks completed this month
            </motion.div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold text-foreground leading-[1.1] tracking-tight mb-6">
              Post a Task.
              <br />
              Get Matched.
              <br />
              <span className="text-primary">Get It Done.</span>
            </h1>

            <p className="text-lg lg:text-xl text-muted-foreground max-w-xl mx-auto lg:mx-0 mb-8 leading-relaxed">
              Taskigate connects people who need work done with skilled taskers nearby — fast, secure, and fair.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start mb-10">
              <Button size="lg" className="h-14 px-8 text-base font-semibold" asChild>
                <Link to="/auth?signup=true&role=client">
                  <Briefcase className="mr-2 h-5 w-5" />
                  Post a Task
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="h-14 px-8 text-base font-semibold" asChild>
                <Link to="/auth?signup=true&role=tasker">
                  <Users className="mr-2 h-5 w-5" />
                  Become a Tasker
                </Link>
              </Button>
            </div>

            {/* Trust indicators */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                <span>Escrow Protected</span>
              </div>
              <div className="flex items-center gap-2">
                <Star className="h-5 w-5 text-warning fill-warning" />
                <span>{stats?.averageRating?.toFixed(1) || "4.8"} avg rating</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-success" />
                <span>ID Verified Taskers</span>
              </div>
            </div>
          </motion.div>

          {/* Right Column - Visual */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="relative hidden lg:block"
          >
            <div className="relative">
              {/* Main dashboard mockup */}
              <div className="bg-card border border-border rounded-2xl shadow-2xl p-6 space-y-4">
                {/* Header */}
                <div className="flex items-center justify-between pb-4 border-b border-border">
                  <div>
                    <h3 className="font-semibold text-foreground">Your Active Tasks</h3>
                    <p className="text-sm text-muted-foreground">3 tasks in progress</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 bg-success/10 text-success text-xs font-medium rounded-full">
                      All Secured
                    </span>
                  </div>
                </div>

                {/* Task list */}
                <div className="space-y-3">
                  {[
                    { title: "Plumbing Repair", budget: "R850", status: "In Progress", bids: 5 },
                    { title: "Garden Cleanup", budget: "R400", status: "Awaiting Bids", bids: 12 },
                    { title: "Electrical Work", budget: "R1,200", status: "Completed", bids: 8 },
                  ].map((task, i) => (
                    <motion.div
                      key={task.title}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.5 + i * 0.1 }}
                      className="flex items-center justify-between p-3 bg-muted/30 rounded-lg"
                    >
                      <div>
                        <p className="font-medium text-foreground text-sm">{task.title}</p>
                        <p className="text-xs text-muted-foreground">{task.bids} bids received</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-primary text-sm">{task.budget}</p>
                        <p className={`text-xs ${
                          task.status === "Completed" ? "text-success" :
                          task.status === "In Progress" ? "text-warning" : "text-muted-foreground"
                        }`}>
                          {task.status}
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* Escrow indicator */}
                <div className="flex items-center gap-3 p-3 bg-primary/5 rounded-lg border border-primary/10">
                  <Shield className="h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm font-medium text-foreground">R2,450 in Escrow</p>
                    <p className="text-xs text-muted-foreground">Protected by TradeSafe</p>
                  </div>
                </div>
              </div>

              {/* Floating elements */}
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.8 }}
                className="absolute -top-6 -right-6 bg-card border border-border rounded-xl p-4 shadow-lg"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center">
                    <CheckCircle className="h-5 w-5 text-success" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground text-sm">Task Completed!</p>
                    <p className="text-xs text-muted-foreground">Payment released</p>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 1 }}
                className="absolute -bottom-4 -left-8 bg-card border border-border rounded-xl p-4 shadow-lg"
              >
                <div className="flex items-center gap-2 mb-2">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 text-warning fill-warning" />
                  ))}
                </div>
                <p className="text-xs text-muted-foreground italic">
                  "Found a great electrician in under an hour!"
                </p>
                <p className="text-xs text-muted-foreground mt-1 font-medium">— Thabo M., Johannesburg</p>
              </motion.div>
            </div>
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 hidden lg:block"
        >
          <button
            onClick={() => scrollToSection("how-it-works")}
            className="flex flex-col items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <span className="text-sm">See how it works</span>
            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
              className="w-6 h-10 rounded-full border-2 border-current flex justify-center pt-2"
            >
              <div className="w-1.5 h-1.5 rounded-full bg-current" />
            </motion.div>
          </button>
        </motion.div>
      </div>
    </section>
  );
};

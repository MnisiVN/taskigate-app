import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Play, Shield, Star, Zap } from "lucide-react";
import { motion } from "framer-motion";
import { usePlatformStats } from "@/hooks/usePlatformStats";

export const HeroSection = () => {
  const { data: stats } = usePlatformStats();

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-primary/5 to-background pt-24 md:pt-28">
      {/* Decorative elements */}
      <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-primary/10 to-transparent pointer-events-none" />
      <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary/20 rounded-full blur-3xl" />
      <div className="absolute top-1/2 -left-20 w-60 h-60 bg-secondary/20 rounded-full blur-3xl" />
      
      <div className="container mx-auto px-4 py-12 lg:py-16">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-8 items-center">
          {/* Left Column - Content */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="relative z-10"
          >
            {/* Live badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-success/10 text-success text-sm font-medium mb-6 border border-success/20">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
              </span>
              {stats?.completedTasks || 0}+ tasks completed this month
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground leading-[1.1] tracking-tight mb-6">
              Get Things Done.
              <br />
              <span className="text-primary">Pay Safely.</span>
            </h1>

            <p className="text-lg text-muted-foreground max-w-lg mb-8 leading-relaxed">
              South Africa's trusted marketplace connecting you with verified local professionals. 
              Your money is protected until the job is done right.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-3 mb-10">
              <Button size="lg" className="h-14 px-8 text-base font-semibold" asChild>
                <Link to="/auth?signup=true&role=client">
                  Post Your First Task
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="h-14 px-8 text-base font-semibold" asChild>
                <Link to="/auth?signup=true&role=tasker">
                  <Play className="mr-2 h-4 w-4 fill-current" />
                  Start Earning
                </Link>
              </Button>
            </div>

            {/* Trust row */}
            <div className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-primary" />
                <span>TradeSafe Escrow</span>
              </div>
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 text-warning fill-warning" />
                <span>{stats?.averageRating?.toFixed(1) || "4.8"} avg rating</span>
              </div>
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-primary" />
                <span>Free to post</span>
              </div>
            </div>
          </motion.div>

          {/* Right Column - Stats Visual */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="relative lg:pl-8"
          >
            <div className="relative">
              {/* Main stats card */}
              <div className="bg-card border border-border rounded-lg p-6 shadow-lg">
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-4 bg-primary/5 rounded-lg">
                    <div className="text-3xl font-bold text-primary mb-1">
                      {stats?.totalTaskers || "500"}+
                    </div>
                    <div className="text-sm text-muted-foreground">Verified Taskers</div>
                  </div>
                  <div className="text-center p-4 bg-success/5 rounded-lg">
                    <div className="text-3xl font-bold text-success mb-1">
                      {stats?.completedTasks || "1,200"}+
                    </div>
                    <div className="text-sm text-muted-foreground">Jobs Completed</div>
                  </div>
                  <div className="text-center p-4 bg-warning/5 rounded-lg">
                    <div className="text-3xl font-bold text-warning mb-1">
                      {stats?.serviceCategories || "100"}+
                    </div>
                    <div className="text-sm text-muted-foreground">Service Types</div>
                  </div>
                  <div className="text-center p-4 bg-muted rounded-lg">
                    <div className="text-3xl font-bold text-foreground mb-1">
                      R0
                    </div>
                    <div className="text-sm text-muted-foreground">To Get Started</div>
                  </div>
                </div>
              </div>

              {/* Floating testimonial */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6, duration: 0.4 }}
                className="absolute -bottom-4 -left-4 bg-card border border-border rounded-lg p-4 shadow-lg max-w-[220px]"
              >
                <div className="flex gap-0.5 mb-2">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-3 w-3 text-warning fill-warning" />
                  ))}
                </div>
                <p className="text-xs text-muted-foreground italic leading-relaxed">
                  "Found a plumber in 2 hours. Payment was secure."
                </p>
                <p className="text-xs text-muted-foreground mt-2 font-medium">— Sarah M., Cape Town</p>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

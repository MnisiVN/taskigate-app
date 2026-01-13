import { motion } from "framer-motion";
import { Shield, BadgeCheck, Lock, Headphones, CheckCircle } from "lucide-react";
import tradesafeLogo from "@/assets/tradesafe-logo.svg";
import { usePlatformStats } from "@/hooks/usePlatformStats";

const trustFeatures = [
  {
    icon: Shield,
    title: "Secure Escrow",
    description: "Your money is held safely by TradeSafe until you approve the work.",
  },
  {
    icon: BadgeCheck,
    title: "ID Verified Taskers",
    description: "Every tasker goes through identity verification before they can bid.",
  },
  {
    icon: Lock,
    title: "Encrypted Payments",
    description: "Bank-grade encryption protects all payment transactions.",
  },
  {
    icon: Headphones,
    title: "Dispute Support",
    description: "Our team fairly mediates any issues between clients and taskers.",
  },
];

export const TrustSection = () => {
  const { data: stats } = usePlatformStats();

  return (
    <section id="trust" className="py-20 lg:py-28 bg-muted/30">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left - Content */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <div className="flex items-center gap-3 mb-6">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Powered by
              </span>
              <img src={tradesafeLogo} alt="TradeSafe" className="h-6" />
            </div>

            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4">
              Trust & Social Proof
            </h2>

            <p className="text-lg text-muted-foreground mb-8">
              We've built Taskigate on a foundation of security and transparency.
              Every transaction is protected by South Africa's leading escrow provider.
            </p>

            <div className="grid sm:grid-cols-2 gap-4">
              {trustFeatures.map((feature, index) => (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="flex items-start gap-3 p-4 bg-background rounded-xl border border-border"
                >
                  <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <feature.icon className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground">{feature.description}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Right - Stats & Visual */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <div className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-3xl p-8 lg:p-12">
              {/* Stats counters */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  className="bg-card border border-border rounded-xl p-5 text-center"
                >
                  <p className="text-3xl lg:text-4xl font-bold text-primary mb-1">
                    {stats?.completedTasks?.toLocaleString() || "5,000"}+
                  </p>
                  <p className="text-sm text-muted-foreground">Tasks Completed</p>
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.1 }}
                  className="bg-card border border-border rounded-xl p-5 text-center"
                >
                  <p className="text-3xl lg:text-4xl font-bold text-success mb-1">
                    {stats?.totalTaskers?.toLocaleString() || "1,200"}+
                  </p>
                  <p className="text-sm text-muted-foreground">Active Taskers</p>
                </motion.div>
              </div>

              {/* Testimonial quote */}
              <div className="bg-card border border-border rounded-xl p-6">
                <div className="flex items-center gap-1 mb-3">
                  {[...Array(5)].map((_, i) => (
                    <span key={i} className="text-warning">★</span>
                  ))}
                </div>
                <blockquote className="text-foreground italic mb-4">
                  "Taskigate helped me find a reliable electrician in under 30 minutes. The escrow gave me peace of mind."
                </blockquote>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
                    N
                  </div>
                  <div>
                    <p className="font-semibold text-foreground text-sm">Nomvula K.</p>
                    <p className="text-xs text-muted-foreground">Cape Town</p>
                  </div>
                </div>
              </div>

              {/* Trust badges */}
              <div className="flex items-center justify-center gap-4 mt-6">
                <div className="flex items-center gap-2 px-4 py-2 bg-background rounded-full border border-border">
                  <CheckCircle className="h-4 w-4 text-success" />
                  <span className="text-sm font-medium text-foreground">Verified</span>
                </div>
                <div className="flex items-center gap-2 px-4 py-2 bg-background rounded-full border border-border">
                  <Lock className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium text-foreground">Secure</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

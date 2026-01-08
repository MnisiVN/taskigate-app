import { motion } from "framer-motion";
import { Shield, BadgeCheck, Lock, Headphones } from "lucide-react";
import tradesafeLogo from "@/assets/tradesafe-logo.svg";

const trustFeatures = [
  {
    icon: Shield,
    title: "Secure Escrow",
    description: "Your money is held safely until you approve the work.",
  },
  {
    icon: BadgeCheck,
    title: "ID Verified",
    description: "Every tasker goes through identity verification.",
  },
  {
    icon: Lock,
    title: "Protected",
    description: "All payments encrypted and secure.",
  },
  {
    icon: Headphones,
    title: "Support",
    description: "Our team mediates any issues fairly.",
  },
];

export const TrustSection = () => {
  return (
    <section className="py-16 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-10 items-center">
          {/* Left - Content */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <div className="flex items-center gap-3 mb-4">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Powered by
              </span>
              <img src={tradesafeLogo} alt="TradeSafe" className="h-5" />
            </div>

            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">
              Your Money Is Safe
            </h2>

            <p className="text-muted-foreground mb-6">
              We partner with TradeSafe to protect every transaction. 
              Funds are only released when you approve the work.
            </p>

            <div className="grid grid-cols-2 gap-4">
              {trustFeatures.map((feature, index) => (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="flex gap-3"
                >
                  <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                    <feature.icon className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground text-sm">
                      {feature.title}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {feature.description}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Right - Visual */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <div className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-lg p-6 lg:p-8">
              <div className="bg-card rounded-lg border border-border p-5 shadow-lg">
                <div className="flex items-center gap-3 mb-4 pb-4 border-b border-border">
                  <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center">
                    <Shield className="h-5 w-5 text-success" />
                  </div>
                  <div>
                    <div className="font-semibold text-foreground text-sm">Payment Protected</div>
                    <div className="text-xs text-muted-foreground">Held in escrow</div>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Plumbing Repair</span>
                    <span className="font-medium text-foreground">R850.00</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Platform Fee (5%)</span>
                    <span className="font-medium text-foreground">R42.50</span>
                  </div>
                  <div className="h-px bg-border my-2" />
                  <div className="flex justify-between">
                    <span className="font-medium text-foreground">Total in Escrow</span>
                    <span className="font-bold text-primary">R892.50</span>
                  </div>
                </div>

                <div className="mt-4 p-2.5 rounded-lg bg-success/10 border border-success/20">
                  <div className="flex items-center gap-2 text-success text-xs font-medium">
                    <Lock className="h-3 w-3" />
                    Funds secured • Release when satisfied
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

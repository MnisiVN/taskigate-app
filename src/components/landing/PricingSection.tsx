import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { CheckCircle, ArrowRight } from "lucide-react";

const pricingFeatures = [
  { text: "Posting a task", detail: "Always free" },
  { text: "Platform fee", detail: "Small % on completion" },
  { text: "Escrow protection", detail: "Included free" },
  { text: "Tasker payouts", detail: "Fast & secure" },
  { text: "Dispute mediation", detail: "Free support" },
];

export const PricingSection = () => {
  return (
    <section id="pricing" className="py-20 lg:py-28 bg-muted/30">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Content */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <span className="inline-block px-4 py-1.5 bg-primary/10 text-primary text-sm font-medium rounded-full mb-4">
              Simple & Transparent
            </span>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4">
              Pricing That Makes Sense
            </h2>
            <p className="text-lg text-muted-foreground mb-8">
              No hidden fees, no surprises. You only pay a small platform fee when the job is done.
            </p>

            <ul className="space-y-4 mb-8">
              {pricingFeatures.map((feature, index) => (
                <motion.li
                  key={feature.text}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="flex items-center gap-3"
                >
                  <CheckCircle className="h-5 w-5 text-success flex-shrink-0" />
                  <span className="text-foreground font-medium">{feature.text}</span>
                  <span className="text-muted-foreground">— {feature.detail}</span>
                </motion.li>
              ))}
            </ul>

            <Button size="lg" asChild>
              <Link to="/auth?signup=true">
                Start Free Today
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </motion.div>

          {/* Visual */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <div className="bg-gradient-to-br from-primary to-primary/80 rounded-3xl p-8 lg:p-12 text-primary-foreground">
              <div className="text-center mb-8">
                <p className="text-primary-foreground/80 text-lg mb-2">Posting tasks is</p>
                <div className="flex items-baseline justify-center gap-1">
                  <span className="text-6xl lg:text-7xl font-bold">Always Free</span>
                </div>
                <p className="text-primary-foreground/80 mt-2">No hidden costs, ever</p>
              </div>

              <div className="bg-primary-foreground/10 backdrop-blur rounded-xl p-6 mb-6">
                <h4 className="font-semibold mb-4 text-lg">What's included:</h4>
                <ul className="space-y-3">
                  {[
                    "Unlimited task postings",
                    "Access to verified taskers",
                    "Secure escrow payments",
                    "In-app messaging",
                    "Rating & review system",
                    "24/7 customer support",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2 text-sm">
                      <CheckCircle className="h-4 w-4" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <p className="text-center text-sm text-primary-foreground/70">
                Tasker platform fee (6-14%) based on Big Five tier — charged upon task completion
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

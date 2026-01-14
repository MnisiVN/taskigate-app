import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  BadgeCheck,
  DollarSign,
  Shield,
  MapPin,
  Scale,
  Sparkles,
  Wallet,
  TrendingUp,
  ArrowRight,
} from "lucide-react";

const clientFeatures = [
  {
    icon: BadgeCheck,
    title: "Verified Taskers",
    description: "Every tasker is ID verified for your peace of mind.",
  },
  {
    icon: DollarSign,
    title: "Transparent Pricing",
    description: "See quotes upfront with no hidden fees.",
  },
  {
    icon: Shield,
    title: "Escrow Protection",
    description: "Your money is safe until you approve the work.",
  },
  {
    icon: MapPin,
    title: "Local & Remote",
    description: "Find help nearby or get remote tasks done.",
  },
];

const taskerFeatures = [
  {
    icon: Scale,
    title: "Fair Offers",
    description: "Compete on skills, not just price. Quality wins.",
  },
  {
    icon: Sparkles,
    title: "Smart Matching",
    description: "Get recommended for tasks matching your skills.",
  },
  {
    icon: Wallet,
    title: "Secure Payouts",
    description: "Get paid fast with protected transactions.",
  },
  {
    icon: TrendingUp,
    title: "Build Reputation",
    description: "Climb the leaderboard and unlock higher tiers.",
  },
];

export const ValueProposition = () => {
  return (
    <section id="why-us" className="scroll-mt-20">
      {/* Section Header */}
      <div className="py-16 lg:py-20 bg-muted/50">
        <div className="mx-auto px-4 sm:px-6 lg:px-[15%] text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <span className="inline-block px-4 py-1.5 bg-primary/10 text-primary text-sm font-medium rounded-full mb-4">
              Why Choose Taskigate
            </span>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4">
              Built for <span className="text-primary">Everyone</span>
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Whether you need work done or want to earn — Taskigate has you covered with secure payments, verified users, and fair opportunities.
            </p>
          </motion.div>
        </div>
      </div>

      {/* For Clients Subsection */}
      <div id="for-clients" className="py-20 lg:py-28 bg-background scroll-mt-20">
        <div className="mx-auto px-4 sm:px-6 lg:px-[15%]">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* Content */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <span className="inline-block px-4 py-1.5 bg-primary/10 text-primary text-sm font-medium rounded-full mb-4">
                For Clients
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4">
                Get Work Done
                <br />
                <span className="text-primary">With Confidence</span>
              </h2>
              <p className="text-lg text-muted-foreground mb-8">
                Whether it's home repairs, deliveries, or digital tasks — find trusted professionals and pay only when satisfied.
              </p>

              <div className="grid sm:grid-cols-2 gap-4 mb-8">
                {clientFeatures.map((feature, index) => (
                  <motion.div
                    key={feature.title}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.1 }}
                    className="flex items-start gap-3 p-4 bg-muted/30 rounded-xl"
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

              <Button size="lg" asChild>
                <Link to="/auth?signup=true&role=client">
                  Post Your First Task
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
            </motion.div>

            {/* Visual */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="relative"
            >
              <div className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-3xl p-8 lg:p-12">
                <div className="bg-card border border-border rounded-2xl p-6 shadow-lg">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="font-semibold text-foreground">Your Task</h3>
                    <span className="px-3 py-1 bg-warning/10 text-warning text-xs font-medium rounded-full">
                      5 New Offers
                    </span>
                  </div>
                  <div className="space-y-3">
                    {[
                      { name: "John M.", rating: 4.9, price: "R750", eta: "Same day" },
                      { name: "Sarah K.", rating: 4.8, price: "R800", eta: "Tomorrow" },
                      { name: "Mike T.", rating: 5.0, price: "R850", eta: "Same day" },
                    ].map((offer, i) => (
                      <div key={i} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center text-primary font-semibold text-sm">
                            {offer.name[0]}
                          </div>
                          <div>
                            <p className="font-medium text-foreground text-sm">{offer.name}</p>
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <span className="text-warning">★</span> {offer.rating}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-primary">{offer.price}</p>
                          <p className="text-xs text-muted-foreground">{offer.eta}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* For Taskers Subsection */}
      <div id="for-taskers" className="py-20 lg:py-28 bg-muted/30 scroll-mt-20">
        <div className="mx-auto px-4 sm:px-6 lg:px-[15%]">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* Visual (left on desktop) - Big Five Tier Fees */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="relative order-2 lg:order-1"
            >
              <div className="bg-gradient-to-br from-success/10 to-success/5 rounded-3xl p-6 lg:p-10">
                <div className="bg-card border border-border rounded-2xl p-6 shadow-lg">
                  <div className="text-center mb-6">
                    <h3 className="font-bold text-foreground text-lg mb-1">Big Five Tier System</h3>
                    <p className="text-sm text-muted-foreground">Earn more, pay less — climb the tiers!</p>
                  </div>
                  
                  <div className="space-y-2">
                    {[
                      { emoji: "🦁", name: "Lion", fee: "6%", earnings: "R75k+", theme: "text-amber-500" },
                      { emoji: "🐘", name: "Elephant", fee: "8%", earnings: "R35k+", theme: "text-slate-500" },
                      { emoji: "🐆", name: "Leopard", fee: "10%", earnings: "R15k+", theme: "text-yellow-600" },
                      { emoji: "🦏", name: "Rhino", fee: "12%", earnings: "R5k+", theme: "text-zinc-500" },
                      { emoji: "🐃", name: "Buffalo", fee: "14%", earnings: "Start", theme: "text-stone-600" },
                    ].map((tier, i) => (
                      <div
                        key={tier.name}
                        className={`flex items-center justify-between p-3 rounded-lg ${i === 0 ? 'bg-success/10 border border-success/30' : 'bg-muted/30'}`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{tier.emoji}</span>
                          <div>
                            <p className={`font-semibold ${i === 0 ? 'text-success' : 'text-foreground'}`}>{tier.name}</p>
                            <p className="text-xs text-muted-foreground">90-day earnings: {tier.earnings}</p>
                          </div>
                        </div>
                        <div className={`text-right font-bold ${i === 0 ? 'text-success' : 'text-foreground'}`}>
                          {tier.fee}
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <p className="text-xs text-muted-foreground text-center mt-4">
                    Platform fee based on your 90-day rolling earnings
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Content */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="order-1 lg:order-2"
            >
              <span className="inline-block px-4 py-1.5 bg-success/10 text-success text-sm font-medium rounded-full mb-4">
                For Taskers
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4">
                Earn On Your
                <br />
                <span className="text-success">Own Terms</span>
              </h2>
              <p className="text-lg text-muted-foreground mb-8">
                Set your rates, choose your jobs, and get paid securely. Build your reputation and grow your income.
              </p>

              <div className="grid sm:grid-cols-2 gap-4 mb-8">
                {taskerFeatures.map((feature, index) => (
                  <motion.div
                    key={feature.title}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.1 }}
                    className="flex items-start gap-3 p-4 bg-background rounded-xl border border-border"
                  >
                    <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                      <feature.icon className="h-5 w-5 text-success" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">{feature.title}</h3>
                      <p className="text-sm text-muted-foreground">{feature.description}</p>
                    </div>
                  </motion.div>
                ))}
              </div>

              <Button size="lg" variant="outline" asChild>
                <Link to="/auth?signup=true&role=tasker">
                  Start Earning Today
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
};

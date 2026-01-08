import { motion } from "framer-motion";
import { Shield, Lock, UserCheck, Gavel, HeadphonesIcon, Wallet } from "lucide-react";
import tradeSafeLogo from "@/assets/tradesafe-logo.svg";

const trustFeatures = [
  {
    icon: UserCheck,
    title: "ID Verified Taskers",
    description: "Every tasker undergoes identity verification before they can accept jobs.",
  },
  {
    icon: Lock,
    title: "Secure Escrow",
    description: "Payments are held safely by TradeSafe until you approve the completed work.",
  },
  {
    icon: Shield,
    title: "Buyer Protection",
    description: "Get a full refund if the work isn't completed as agreed.",
  },
  {
    icon: Gavel,
    title: "Dispute Resolution",
    description: "Our team mediates any issues to ensure fair outcomes for everyone.",
  },
  {
    icon: Wallet,
    title: "Instant Payouts",
    description: "Taskers get paid immediately when work is approved. No waiting.",
  },
  {
    icon: HeadphonesIcon,
    title: "24/7 Support",
    description: "Our support team is always here to help with any questions.",
  },
];

export const TrustSection = () => {
  return (
    <section id="trust" className="py-20 bg-muted/30">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <div className="flex items-center justify-center gap-4 mb-6">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground">
              Trust & Safety
            </h2>
          </div>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
            Your security is our priority. We've partnered with TradeSafe to ensure 
            every transaction is protected.
          </p>
          
          {/* TradeSafe Badge */}
          <div className="inline-flex items-center gap-3 px-6 py-3 bg-background rounded-lg border border-border">
            <span className="text-sm text-muted-foreground">Secured by</span>
            <img src={tradeSafeLogo} alt="TradeSafe" className="h-6" />
          </div>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {trustFeatures.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="bg-background rounded-lg p-6 border border-border"
            >
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <feature.icon className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">
                {feature.title}
              </h3>
              <p className="text-sm text-muted-foreground">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

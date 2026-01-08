import { motion } from "framer-motion";
import { 
  FileText, 
  Users, 
  CreditCard, 
  CheckCircle,
  Search,
  Send,
  Wallet
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const clientSteps = [
  {
    icon: FileText,
    title: "Post Your Task",
    description: "Describe what you need done and set your budget.",
  },
  {
    icon: Users,
    title: "Get Quotes",
    description: "Receive bids from verified taskers nearby.",
  },
  {
    icon: CreditCard,
    title: "Pay Securely",
    description: "Payment held in escrow until job is complete.",
  },
  {
    icon: CheckCircle,
    title: "Approve & Release",
    description: "Approve the work and release payment.",
  },
];

const taskerSteps = [
  {
    icon: Search,
    title: "Browse Tasks",
    description: "Find tasks matching your skills.",
  },
  {
    icon: Send,
    title: "Submit Your Bid",
    description: "Quote your price and timeline.",
  },
  {
    icon: CheckCircle,
    title: "Complete the Job",
    description: "Do great work and submit evidence.",
  },
  {
    icon: Wallet,
    title: "Get Paid",
    description: "Funds released instantly upon approval.",
  },
];

export const HowItWorks = () => {
  return (
    <section className="py-16 bg-muted/30">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-10"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">
            How It Works
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Whether you need help or want to earn, getting started is simple.
          </p>
        </motion.div>

        <Tabs defaultValue="clients" className="max-w-4xl mx-auto">
          <TabsList className="grid w-full max-w-sm mx-auto grid-cols-2 mb-8">
            <TabsTrigger value="clients">I Need Help</TabsTrigger>
            <TabsTrigger value="taskers">I Want to Earn</TabsTrigger>
          </TabsList>

          <TabsContent value="clients">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {clientSteps.map((step, index) => (
                <motion.div
                  key={step.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="relative bg-card border border-border rounded-lg p-5 text-center"
                >
                  <div className="absolute -top-2.5 -left-2.5 w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">
                    {index + 1}
                  </div>
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 text-primary mb-3">
                    <step.icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold text-foreground text-sm mb-1">{step.title}</h3>
                  <p className="text-xs text-muted-foreground">{step.description}</p>
                </motion.div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="taskers">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {taskerSteps.map((step, index) => (
                <motion.div
                  key={step.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="relative bg-card border border-border rounded-lg p-5 text-center"
                >
                  <div className="absolute -top-2.5 -left-2.5 w-6 h-6 rounded-full bg-secondary text-secondary-foreground text-xs font-bold flex items-center justify-center">
                    {index + 1}
                  </div>
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-secondary/10 text-secondary-foreground mb-3">
                    <step.icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold text-foreground text-sm mb-1">{step.title}</h3>
                  <p className="text-xs text-muted-foreground">{step.description}</p>
                </motion.div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
};

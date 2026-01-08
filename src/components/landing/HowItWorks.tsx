import { motion } from "framer-motion";
import { FileText, Users, CreditCard, CheckCircle, Search, Send, Wallet, TrendingUp } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const clientSteps = [
  {
    icon: FileText,
    title: "Post Your Task",
    description: "Describe what you need done, set your budget, and add photos if needed.",
  },
  {
    icon: Users,
    title: "Get Bids",
    description: "Receive competitive bids from verified taskers in your area.",
  },
  {
    icon: CreditCard,
    title: "Pay Securely",
    description: "Your payment is held in TradeSafe escrow until the job is complete.",
  },
  {
    icon: CheckCircle,
    title: "Job Done",
    description: "Approve the work and the tasker gets paid. Leave a review!",
  },
];

const taskerSteps = [
  {
    icon: Search,
    title: "Browse Tasks",
    description: "Find jobs that match your skills and location preferences.",
  },
  {
    icon: Send,
    title: "Submit Bids",
    description: "Send competitive proposals with your price and estimated timeline.",
  },
  {
    icon: CheckCircle,
    title: "Complete Work",
    description: "Do great work, submit evidence, and request completion approval.",
  },
  {
    icon: Wallet,
    title: "Get Paid",
    description: "Funds are released to your wallet. Withdraw anytime.",
  },
];

const StepCard = ({ step, index }: { step: typeof clientSteps[0]; index: number }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.5, delay: index * 0.1 }}
    className="relative flex flex-col items-center text-center p-6"
  >
    {/* Step Number */}
    <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">
      {index + 1}
    </div>
    
    {/* Icon */}
    <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4 mt-4">
      <step.icon className="h-8 w-8 text-primary" />
    </div>
    
    {/* Content */}
    <h3 className="text-lg font-semibold text-foreground mb-2">{step.title}</h3>
    <p className="text-sm text-muted-foreground">{step.description}</p>
  </motion.div>
);

export const HowItWorks = () => {
  return (
    <section id="how-it-works" className="py-20 bg-muted/30">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            How It Works
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Whether you need help or want to earn, getting started is easy.
          </p>
        </motion.div>

        <Tabs defaultValue="clients" className="max-w-4xl mx-auto">
          <TabsList className="grid w-full max-w-md mx-auto grid-cols-2 mb-12">
            <TabsTrigger value="clients">For Clients</TabsTrigger>
            <TabsTrigger value="taskers">For Taskers</TabsTrigger>
          </TabsList>

          <TabsContent value="clients">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {clientSteps.map((step, index) => (
                <StepCard key={step.title} step={step} index={index} />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="taskers">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {taskerSteps.map((step, index) => (
                <StepCard key={step.title} step={step} index={index} />
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
};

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
    details: "Create a detailed task listing in minutes. Add photos, specify your location, set your preferred dates, and define your budget range. The more detail you provide, the better quotes you'll receive from qualified taskers.",
  },
  {
    icon: Users,
    title: "Get Quotes",
    description: "Receive bids from verified taskers nearby.",
    details: "Watch as verified local taskers submit competitive bids. Review their profiles, ratings, completed jobs, and portfolio before making your choice. You're always in control of who you hire.",
  },
  {
    icon: CreditCard,
    title: "Pay Securely",
    description: "Payment held in escrow until job is complete.",
    details: "Your payment is held safely in escrow by TradeSafe, South Africa's leading escrow provider. The tasker only gets paid once you're completely satisfied with the work—protecting both parties.",
  },
  {
    icon: CheckCircle,
    title: "Approve & Release",
    description: "Approve the work and release payment.",
    details: "Once the job is done, review the work and approve completion. Payment is released instantly to the tasker. Leave a review to help other clients find great taskers.",
  },
];

const taskerSteps = [
  {
    icon: Search,
    title: "Browse Tasks",
    description: "Find tasks matching your skills.",
    details: "Explore hundreds of local tasks across multiple categories. Filter by location, budget, and skill requirements to find the perfect opportunities that match your expertise and availability.",
  },
  {
    icon: Send,
    title: "Submit Your Bid",
    description: "Quote your price and timeline.",
    details: "Submit competitive bids with your proposed price and estimated completion time. Stand out by showcasing relevant experience from your portfolio and explaining your approach to the task.",
  },
  {
    icon: CheckCircle,
    title: "Complete the Job",
    description: "Do great work and submit evidence.",
    details: "Deliver excellent work and document your progress with photos. Submit completion evidence when you're done so the client can review and approve. Quality work leads to great reviews and repeat clients.",
  },
  {
    icon: Wallet,
    title: "Get Paid",
    description: "Funds released instantly upon approval.",
    details: "Once the client approves your work, payment is released instantly to your Taskigate wallet. Withdraw to your bank account anytime. Build your reputation and climb the leaderboard to unlock higher earning tiers.",
  },
];

export const HowItWorks = () => {
  return (
    <section className="py-16 bg-muted/30">
      <div className="mx-auto px-[15%]">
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

        <Tabs defaultValue="clients" className="w-full">
          <TabsList className="grid w-full max-w-sm mx-auto grid-cols-2 mb-8">
            <TabsTrigger value="clients">I Need Help</TabsTrigger>
            <TabsTrigger value="taskers">I Want to Earn</TabsTrigger>
          </TabsList>

          <TabsContent value="clients">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {clientSteps.map((step, index) => (
                <motion.div
                  key={step.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="relative bg-card border border-border rounded-xl p-6"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0">
                      <div className="absolute -top-2.5 -left-2.5 w-7 h-7 rounded-full bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center">
                        {index + 1}
                      </div>
                      <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-primary/10 text-primary">
                        <step.icon className="h-6 w-6" />
                      </div>
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground text-lg mb-1">{step.title}</h3>
                      <p className="text-sm text-muted-foreground font-medium mb-2">{step.description}</p>
                      <p className="text-sm text-muted-foreground/80 leading-relaxed">{step.details}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="taskers">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {taskerSteps.map((step, index) => (
                <motion.div
                  key={step.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="relative bg-card border border-border rounded-xl p-6"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0">
                      <div className="absolute -top-2.5 -left-2.5 w-7 h-7 rounded-full bg-secondary text-secondary-foreground text-sm font-bold flex items-center justify-center">
                        {index + 1}
                      </div>
                      <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-secondary/10 text-secondary-foreground">
                        <step.icon className="h-6 w-6" />
                      </div>
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground text-lg mb-1">{step.title}</h3>
                      <p className="text-sm text-muted-foreground font-medium mb-2">{step.description}</p>
                      <p className="text-sm text-muted-foreground/80 leading-relaxed">{step.details}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
};

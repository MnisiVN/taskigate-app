import { motion } from "framer-motion";
import { FileText, Users, CreditCard, Star, ArrowRight } from "lucide-react";

const steps = [
  {
    icon: FileText,
    number: "01",
    title: "Post a Task",
    description: "Describe the job and set your budget",
    details: "Create a detailed task listing in minutes. Add photos, specify your location, and set your preferred dates.",
  },
  {
    icon: Users,
    number: "02",
    title: "Get Smart Matches",
    description: "AI recommends the best taskers",
    details: "Our algorithm matches you with verified local taskers based on skills, ratings, and availability.",
  },
  {
    icon: CreditCard,
    number: "03",
    title: "Choose & Escrow",
    description: "Funds are safely held until completion",
    details: "Select your tasker and make payment. Your money is protected in escrow until the job is done right.",
  },
  {
    icon: Star,
    number: "04",
    title: "Done & Rated",
    description: "Task completed, both sides rate each other",
    details: "Approve the work, release payment, and leave a review. Build trust in the community.",
  },
];

export const HowItWorks = () => {
  return (
    <section id="how-it-works" className="py-20 lg:py-28 bg-background">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="inline-block px-4 py-1.5 bg-primary/10 text-primary text-sm font-medium rounded-full mb-4">
            Simple Process
          </span>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4">
            How Taskigate Works
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            From posting a task to getting it done — it's fast, fair, and fully protected.
          </p>
        </motion.div>

        {/* Steps */}
        <div className="relative">
          {/* Connection line */}
          <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-border hidden lg:block" style={{ transform: 'translateY(-50%)' }} />

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-6 relative">
            {steps.map((step, index) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="relative"
              >
                <div className="bg-card border border-border rounded-2xl p-6 h-full hover:border-primary/30 hover:shadow-lg transition-all duration-300 group">
                  {/* Number badge */}
                  <div className="absolute -top-3 left-6 px-3 py-1 bg-primary text-primary-foreground text-sm font-bold rounded-lg">
                    {step.number}
                  </div>

                  {/* Icon */}
                  <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mb-5 mt-2 group-hover:bg-primary/20 transition-colors">
                    <step.icon className="h-7 w-7 text-primary" />
                  </div>

                  <h3 className="text-xl font-bold text-foreground mb-2">{step.title}</h3>
                  <p className="text-primary font-medium text-sm mb-3">{step.description}</p>
                  <p className="text-muted-foreground text-sm leading-relaxed">{step.details}</p>
                </div>

                {/* Arrow between steps (desktop) */}
                {index < steps.length - 1 && (
                  <div className="hidden lg:flex absolute top-1/2 -right-3 transform -translate-y-1/2 z-10">
                    <div className="w-6 h-6 bg-background border border-border rounded-full flex items-center justify-center">
                      <ArrowRight className="h-3 w-3 text-primary" />
                    </div>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

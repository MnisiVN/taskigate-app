import { motion } from "framer-motion";
import { HelpCircle, Users, Briefcase, Wallet, Shield } from "lucide-react";
import { LandingNav } from "@/components/landing/LandingNav";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { CTASection } from "@/components/landing/CTASection";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqCategories = [
  {
    id: "general",
    title: "General Questions",
    icon: HelpCircle,
    questions: [
      {
        q: "What is Taskigate?",
        a: "Taskigate is a trusted marketplace connecting clients with skilled local taskers for home services, repairs, deliveries, and more. We make it easy to get things done with escrow-protected payments and verified professionals.",
      },
      {
        q: "How does Taskigate work?",
        a: "It's simple: Post a task describing what you need, receive bids from qualified taskers, choose the best fit, and pay securely through our escrow system. The tasker completes the work, you approve it, and they get paid.",
      },
      {
        q: "Is Taskigate available in my area?",
        a: "Taskigate is currently available across South Africa. We're expanding to new areas regularly. Enter your location when posting a task to see available taskers near you.",
      },
      {
        q: "Do I need to download an app?",
        a: "Taskigate works great in your browser, but you can also install our Progressive Web App (PWA) for a native app-like experience with push notifications and offline access.",
      },
    ],
  },
  {
    id: "clients",
    title: "For Clients",
    icon: Users,
    questions: [
      {
        q: "How do I post a task?",
        a: "Click 'Post a Task', describe what you need, set your budget and preferred dates, add any photos, and publish. You'll start receiving bids from interested taskers within minutes.",
      },
      {
        q: "How do I choose the right tasker?",
        a: "Review each tasker's profile, ratings, reviews, and bid details. Look at their tier level (Bronze to Diamond), verification status, and past work. You can also message them before accepting a bid.",
      },
      {
        q: "What if I'm not satisfied with the work?",
        a: "We have a resolution process in place. You can request amendments, raise issues, or escalate to our support team. Funds remain in escrow until you're satisfied or a resolution is reached.",
      },
      {
        q: "Can I cancel a task after posting?",
        a: "Yes, you can cancel open tasks anytime. Once a bid is accepted and escrow is funded, cancellation terms apply. If work hasn't started, you'll typically receive a full refund.",
      },
    ],
  },
  {
    id: "taskers",
    title: "For Taskers",
    icon: Briefcase,
    questions: [
      {
        q: "How do I become a tasker?",
        a: "Sign up, complete your profile with skills and service areas, verify your identity through our KYC process, and start bidding on tasks. The more complete your profile, the more trust you'll build.",
      },
      {
        q: "How much can I earn?",
        a: "Earnings depend on your skills, location, and availability. Top taskers on our platform earn significant income. You set your own rates when bidding, so you're in control of your earnings.",
      },
      {
        q: "What are the tier levels?",
        a: "Taskers progress through Bronze, Silver, Gold, Platinum, and Diamond tiers based on completed tasks, ratings, and reliability. Higher tiers unlock benefits like priority visibility and lower fees.",
      },
      {
        q: "How do I get more jobs?",
        a: "Maintain high ratings, respond quickly to tasks, complete your profile, add portfolio items, and keep your availability updated. Being verified and having good reviews significantly increases your chances.",
      },
    ],
  },
  {
    id: "payments",
    title: "Payments & Escrow",
    icon: Wallet,
    questions: [
      {
        q: "How does escrow protection work?",
        a: "When a bid is accepted, the client funds the escrow. The money is held securely by our payment partner, TradeSafe, until the task is completed and approved. This protects both parties.",
      },
      {
        q: "What payment methods are accepted?",
        a: "We accept credit/debit cards, EFT, and other local payment methods through our secure payment gateway. All transactions are encrypted and PCI-compliant.",
      },
      {
        q: "When do taskers get paid?",
        a: "Once you mark a task as complete and the client approves (or the review period expires), funds are released to your wallet. You can then withdraw to your bank account.",
      },
      {
        q: "What are the platform fees?",
        a: "We charge a small percentage fee on completed tasks. The exact fee depends on your tier level—higher tiers enjoy lower fees. All fees are transparent and shown before you accept a task.",
      },
      {
        q: "How do I withdraw my earnings?",
        a: "Go to your Wallet, click Withdraw, enter the amount, and confirm. Withdrawals are processed to your linked bank account, typically within 1-3 business days.",
      },
    ],
  },
];

const FAQ = () => {
  return (
    <div className="min-h-screen bg-background">
      <LandingNav />

      {/* Hero Section */}
      <section className="pt-32 pb-16 px-[10%] lg:px-[15%]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-3xl mx-auto"
        >
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full mb-6">
            <Shield className="h-4 w-4" />
            <span className="text-sm font-medium">Help Centre</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-6">
            Frequently Asked Questions
          </h1>
          <p className="text-lg text-muted-foreground">
            Find answers to common questions about Taskigate, how it works, and
            how to get the most out of our platform.
          </p>
        </motion.div>
      </section>

      {/* FAQ Categories */}
      <section className="pb-20 px-[10%] lg:px-[15%]">
        <div className="grid md:grid-cols-2 gap-8 max-w-6xl mx-auto">
          {faqCategories.map((category, categoryIndex) => (
            <motion.div
              key={category.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: categoryIndex * 0.1 }}
              className="bg-card rounded-xl border p-6"
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 rounded-lg bg-primary/10">
                  <category.icon className="h-5 w-5 text-primary" />
                </div>
                <h2 className="text-xl font-semibold">{category.title}</h2>
              </div>

              <Accordion type="single" collapsible className="space-y-2">
                {category.questions.map((item, index) => (
                  <AccordionItem
                    key={index}
                    value={`${category.id}-${index}`}
                    className="border rounded-lg px-4"
                  >
                    <AccordionTrigger className="text-left text-sm font-medium hover:no-underline">
                      {item.q}
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground text-sm">
                      {item.a}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Still Have Questions */}
      <section className="pb-20 px-[10%] lg:px-[15%]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="max-w-2xl mx-auto text-center bg-muted/50 rounded-2xl p-8"
        >
          <HelpCircle className="h-12 w-12 text-primary mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-3">Still have questions?</h2>
          <p className="text-muted-foreground mb-6">
            Can't find the answer you're looking for? Our support team is here
            to help.
          </p>
          <a
            href="/landing/contact"
            className="inline-flex items-center justify-center rounded-md bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Contact Support
          </a>
        </motion.div>
      </section>

      <CTASection />
      <LandingFooter />
    </div>
  );
};

export default FAQ;

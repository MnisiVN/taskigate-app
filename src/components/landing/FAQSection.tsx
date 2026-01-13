import { motion } from "framer-motion";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqCategories = [
  {
    title: "General Questions",
    faqs: [
      {
        question: "What is Taskigate?",
        answer:
          "Taskigate is South Africa's trusted task marketplace that connects people who need work done with skilled, verified taskers. From home repairs to deliveries, we make it easy to post tasks and get matched with the right person for the job.",
      },
      {
        question: "How does Taskigate work?",
        answer:
          "It's simple: Post a task describing what you need, receive offers from verified taskers, choose the best fit, and pay securely through our TradeSafe escrow system. The tasker completes the work, you approve it, and payment is released.",
      },
      {
        question: "Is Taskigate available in my area?",
        answer:
          "Taskigate is currently available across South Africa, with taskers in major cities including Johannesburg, Cape Town, Durban, Pretoria, and Port Elizabeth. We're expanding rapidly to cover more areas.",
      },
      {
        question: "Do I need to download an app?",
        answer:
          "Taskigate works great in your browser on any device. You can also install it as a Progressive Web App (PWA) on your phone for an app-like experience with push notifications and offline access.",
      },
      {
        question: "Is my personal information safe?",
        answer:
          "Absolutely. We use industry-standard encryption and security practices to protect your data. Your personal details are never shared with other users without your consent, and all payments are processed through secure, PCI-compliant systems.",
      },
    ],
  },
  {
    title: "For Clients",
    faqs: [
      {
        question: "How do I post a task?",
        answer:
          "Click 'Post a Task', describe what you need done, set your budget, choose a location, and add any relevant photos. Your task will be visible to qualified taskers who can then submit offers.",
      },
      {
        question: "How do I choose the right tasker?",
        answer:
          "Review each tasker's profile, ratings, reviews, and offer details. You can see their verification status, completed tasks count, and read feedback from previous clients. Choose the tasker that best fits your needs and budget.",
      },
      {
        question: "What if I'm not satisfied with the work?",
        answer:
          "If there's an issue with the completed work, you can request amendments or raise a dispute before releasing payment. Our support team will mediate fairly and help resolve any problems. Your payment is protected in escrow until you're satisfied.",
      },
      {
        question: "Can I cancel a task after posting?",
        answer:
          "Yes, you can cancel a task before accepting an offer at no cost. If you've already funded escrow but work hasn't started, you can request a refund. Once work begins, cancellation terms depend on the specific situation.",
      },
      {
        question: "Can I invite a specific tasker to my task?",
        answer:
          "Yes! If you've worked with a tasker before or found someone you'd like to hire, you can send them a direct invitation to your task. They'll receive a notification and can submit an offer exclusively for your job.",
      },
    ],
  },
  {
    title: "For Taskers",
    faqs: [
      {
        question: "How do I become a tasker?",
        answer:
          "Sign up, complete your profile with your skills and experience, then verify your identity through our KYC process. Once verified, you can start browsing and making offers on tasks that match your expertise.",
      },
      {
        question: "How much can I earn?",
        answer:
          "Your earnings depend on the tasks you complete and your rates. Many taskers earn competitive rates for their skills. Set your own prices, choose your jobs, and build your reputation to attract higher-paying clients.",
      },
      {
        question: "What are the tier levels?",
        answer:
          "Taskers progress through tiers (Bronze, Silver, Gold, Platinum) based on completed tasks, ratings, and reliability. Higher tiers unlock benefits like priority job matching, lower platform fees, and exclusive access to premium tasks.",
      },
      {
        question: "How do I get more jobs?",
        answer:
          "Maintain high ratings by delivering quality work, respond quickly to task invitations, keep your profile complete and updated, and build a strong portfolio. Verified taskers with good reviews naturally attract more clients.",
      },
      {
        question: "What skills are in demand?",
        answer:
          "High-demand categories include home maintenance, plumbing, electrical work, cleaning, deliveries, and tech support. However, there's work for almost any skill—check the categories to see what matches your expertise.",
      },
    ],
  },
  {
    title: "Payments & Escrow",
    faqs: [
      {
        question: "How does escrow protection work?",
        answer:
          "When you hire a tasker, your payment is held securely by TradeSafe (South Africa's leading escrow provider). The tasker only receives payment once you approve the completed work. This protects both clients and taskers.",
      },
      {
        question: "What payment methods are accepted?",
        answer:
          "We accept EFT bank transfers, credit/debit cards, and instant EFT through our secure payment partners. All transactions are processed through TradeSafe for maximum security.",
      },
      {
        question: "When do taskers get paid?",
        answer:
          "Once the client approves the completed work, payment is instantly released to your Taskigate wallet. You can then withdraw funds to your bank account anytime with fast, secure transfers.",
      },
      {
        question: "What are the platform fees?",
        answer:
          "Posting a task is free. We charge a small platform fee (5-10% depending on your tier) only when a task is successfully completed. This covers payment processing, escrow protection, and platform maintenance.",
      },
      {
        question: "How do I withdraw my earnings?",
        answer:
          "Navigate to your Wallet, click Withdraw, enter the amount, and confirm your bank details. Withdrawals are typically processed within 1-2 business days directly to your South African bank account.",
      },
    ],
  },
];

export const FAQSection = () => {
  return (
    <section id="faqs" className="py-20 lg:py-28 bg-background">
      <div className="mx-auto px-4 sm:px-6 lg:px-[15%]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <span className="inline-block px-4 py-1.5 bg-primary/10 text-primary text-sm font-medium rounded-full mb-4">
            FAQs
          </span>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4">
            Frequently Asked Questions
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Everything you need to know about using Taskigate.
          </p>
        </motion.div>

        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-10">
          {faqCategories.map((category, categoryIndex) => (
            <motion.div
              key={category.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: categoryIndex * 0.1 }}
            >
              <h3 className="text-xl font-semibold text-foreground mb-4 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-primary" />
                {category.title}
              </h3>
              <Accordion type="single" collapsible className="space-y-3">
                {category.faqs.map((faq, index) => (
                  <AccordionItem
                    key={index}
                    value={`${category.title}-${index}`}
                    className="bg-card border border-border rounded-xl px-6 data-[state=open]:border-primary/30"
                  >
                    <AccordionTrigger className="text-left font-medium text-foreground hover:text-primary hover:no-underline py-4">
                      {faq.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground pb-4 leading-relaxed">
                      {faq.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

import { motion } from "framer-motion";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    question: "How does the escrow system work?",
    answer:
      "When you hire a tasker, your payment is held securely by TradeSafe (South Africa's leading escrow provider). The tasker only receives payment once you approve the completed work. This protects both clients and taskers.",
  },
  {
    question: "Is it free to post a task?",
    answer:
      "Yes! Posting a task is completely free. You only pay a small platform fee (5-10%) when the task is successfully completed and you release payment to the tasker.",
  },
  {
    question: "How are taskers verified?",
    answer:
      "All taskers must complete our ID verification process before they can bid on tasks. We verify their identity documents to ensure a safe and trustworthy marketplace.",
  },
  {
    question: "What if I'm not satisfied with the work?",
    answer:
      "If there's an issue with the completed work, you can request revisions or raise a dispute. Our support team will mediate fairly and help resolve any problems before payment is released.",
  },
  {
    question: "How do I get paid as a tasker?",
    answer:
      "Once the client approves your work, payment is instantly released to your Taskigate wallet. You can withdraw funds to your bank account at any time with fast, secure transfers.",
  },
  {
    question: "Can I choose which tasks to bid on?",
    answer:
      "Absolutely! As a tasker, you have full control over which tasks you bid on, your pricing, and your availability. You choose the work that fits your skills and schedule.",
  },
];

export const FAQSection = () => {
  return (
    <section id="faqs" className="py-20 lg:py-28">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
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

        <div className="max-w-3xl mx-auto">
          <Accordion type="single" collapsible className="space-y-4">
            {faqs.map((faq, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.05 }}
              >
                <AccordionItem
                  value={`item-${index}`}
                  className="bg-card border border-border rounded-xl px-6 data-[state=open]:border-primary/30"
                >
                  <AccordionTrigger className="text-left font-semibold text-foreground hover:text-primary hover:no-underline py-5">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground pb-5 leading-relaxed">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              </motion.div>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
};

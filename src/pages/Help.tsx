import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  ArrowLeft, 
  Search, 
  ChevronRight,
  HelpCircle,
  CircleHelp,
  CreditCard,
  Shield,
  Users,
  Briefcase,
  MessageSquare,
  Star,
  Clock
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ResponsiveShell } from "@/components/layout/ResponsiveShell";

const helpCategories = [
  {
    id: "getting-started",
    icon: HelpCircle,
    title: "Getting Started",
    description: "Learn the basics of using Taskable",
  },
  {
    id: "payments",
    icon: CreditCard,
    title: "Payments & Wallet",
    description: "Billing, payments, and withdrawals",
  },
  {
    id: "escrow",
    icon: Shield,
    title: "Escrow & Security",
    description: "How your money is protected",
  },
  {
    id: "taskers",
    icon: Users,
    title: "For Taskers",
    description: "Bidding, completing tasks, and earnings",
  },
  {
    id: "clients",
    icon: Briefcase,
    title: "For Clients",
    description: "Posting tasks and hiring taskers",
  },
  {
    id: "issues",
    icon: CircleHelp,
    title: "Issues & Escalations",
    description: "Resolving problems with tasks",
  },
];

const faqItems = [
  {
    category: "getting-started",
    question: "How do I create an account?",
    answer: "You can create an account by tapping 'Sign Up' on the login screen. Enter your email and create a password, or sign up using Google. Once registered, complete your profile to get started."
  },
  {
    category: "getting-started",
    question: "What is Taskable?",
    answer: "Taskable is a platform that connects clients who need tasks done with skilled taskers who can complete them. Whether you need home repairs, cleaning, deliveries, or professional services, Taskable makes it easy to find verified help."
  },
  {
    category: "getting-started",
    question: "How do I become a Tasker?",
    answer: "To become a tasker, go to your Profile and tap 'Become a Tasker'. You'll need to complete identity verification (KYC), set up your skills, service areas, and availability. Once verified, you can start bidding on tasks."
  },
  {
    category: "payments",
    question: "How do payments work?",
    answer: "When a client accepts your bid, the payment is held in escrow via TradeSafe until the task is completed. Once you mark the task complete and the client approves, funds are released to your wallet. You can then withdraw to your bank account."
  },
  {
    category: "payments",
    question: "How do I add funds to my wallet?",
    answer: "Go to your Wallet and tap 'Add Funds'. You can add money via bank transfer or card payment. Added funds can be used to pay for tasks or kept for future use."
  },
  {
    category: "payments",
    question: "How do I withdraw my earnings?",
    answer: "Navigate to your Wallet and tap 'Withdraw'. Enter the amount and confirm your bank details. Withdrawals typically take 1-3 business days to process."
  },
  {
    category: "escrow",
    question: "What is escrow and how does it protect me?",
    answer: "Escrow is a secure payment system where the client's payment is held by TradeSafe (a trusted third party) until the task is completed satisfactorily. This protects both clients (who only pay for completed work) and taskers (who are guaranteed payment for work done)."
  },
  {
    category: "escrow",
    question: "When are funds released from escrow?",
    answer: "Funds are released when: 1) The tasker marks the task complete and the client approves, or 2) The review period expires without the client raising an issue, or 3) A dispute is resolved in the tasker's favor."
  },
  {
    category: "taskers",
    question: "How do I bid on a task?",
    answer: "Browse available tasks in the Discover section or on your Tasker home screen. Tap on a task to view details, then submit your bid with your proposed price and estimated completion time. Include a message explaining why you're the right person for the job."
  },
  {
    category: "taskers",
    question: "What happens when my bid is accepted?",
    answer: "You'll receive a notification when your bid is accepted. The client will fund the escrow, and once confirmed, you can start working. Communicate with the client through the in-app messaging to coordinate details."
  },
  {
    category: "taskers",
    question: "How do I complete a task?",
    answer: "When you've finished the work, go to the task details and tap 'Request Completion'. Upload photos as evidence of your work. The client will review and approve the completion, releasing your payment."
  },
  {
    category: "clients",
    question: "How do I post a task?",
    answer: "Tap the '+' button or 'Post a Task' on your home screen. Describe what you need done, set your budget, choose a category, add your location, and upload any relevant photos. Then publish to receive bids from taskers."
  },
  {
    category: "clients",
    question: "How do I choose a tasker?",
    answer: "Review the bids you receive, checking each tasker's rating, reviews, completion rate, and their message. You can also view their profile and portfolio. Accept the bid that best matches your needs and budget."
  },
  {
    category: "clients",
    question: "What if I'm not satisfied with the work?",
    answer: "If the tasker requests completion but you're not satisfied, you can decline and explain why. You can request amendments or, if you can't resolve it, escalate to our support team who will review the case."
  },
  {
    category: "issues",
    question: "How do I raise an issue with a task?",
    answer: "On the task details page, tap 'Raise Issue'. Select the type of issue, provide details and evidence, and submit. The tasker will be notified and have a chance to respond. If you can't resolve it together, you can escalate to our team."
  },
  {
    category: "issues",
    question: "How are escalations resolved?",
    answer: "Our support team reviews all evidence from both parties. We aim to resolve escalations fairly based on the task requirements, communication history, and evidence provided. Resolutions may include full or partial refunds, or releasing payment to the tasker."
  },
  {
    category: "issues",
    question: "What is the review period?",
    answer: "After a tasker requests completion, clients have a review period (typically 3 days) to approve the work or raise any issues. If no action is taken, the completion is auto-approved and funds are released."
  },
];

const Help = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const filteredFaqs = faqItems.filter(faq => {
    const matchesSearch = searchQuery === "" || 
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === null || faq.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const selectedCategoryData = helpCategories.find(c => c.id === selectedCategory);

  return (
    <ResponsiveShell hideBottomNav>
      <div className="min-h-screen bg-background">
        {/* Mobile Header - Teal */}
        <div className="bg-primary text-primary-foreground sticky top-0 z-10 lg:hidden">
          <div className="flex items-center gap-2 px-4 py-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => selectedCategory ? setSelectedCategory(null) : navigate('/profile')}
              className="shrink-0 h-9 w-9 text-primary-foreground hover:bg-primary-foreground/20"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <span className="text-base font-semibold">
              {selectedCategory ? selectedCategoryData?.title : "Help Center"}
            </span>
          </div>
        </div>

        <main className="container mx-auto px-4 py-6 max-w-2xl">
          {/* Desktop Header */}
          <div className="hidden lg:flex items-center gap-3 mb-6">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => selectedCategory ? setSelectedCategory(null) : navigate('/profile')}
              className="shrink-0"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-2xl font-bold">
              {selectedCategory ? selectedCategoryData?.title : "Help Center"}
            </h1>
          </div>

          {/* Search */}
          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search for help..." 
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Show categories or FAQs */}
          {!selectedCategory && searchQuery === "" ? (
            <>
              {/* Quick Actions */}
              <div className="grid grid-cols-2 gap-3 mb-6">
                <Button 
                  variant="outline" 
                  className="h-auto py-4 flex flex-col gap-2"
                  onClick={() => navigate('/support')}
                >
                  <MessageSquare className="h-5 w-5 text-primary" />
                  <span className="text-sm">Contact Support</span>
                </Button>
                <Button 
                  variant="outline" 
                  className="h-auto py-4 flex flex-col gap-2"
                  onClick={() => navigate('/my-tasks?tab=issues')}
                >
                  <Shield className="h-5 w-5 text-primary" />
                  <span className="text-sm">My Issues</span>
                </Button>
              </div>

              {/* Categories */}
              <h2 className="text-sm font-medium text-muted-foreground mb-3">Browse Topics</h2>
              <Card className="divide-y">
                {helpCategories.map((category) => {
                  const Icon = category.icon;
                  return (
                    <button
                      key={category.id}
                      onClick={() => setSelectedCategory(category.id)}
                      className="w-full p-4 flex items-center gap-4 hover:bg-accent/5 transition-colors text-left"
                    >
                      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                        <Icon className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium">{category.title}</p>
                        <p className="text-sm text-muted-foreground truncate">{category.description}</p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0" />
                    </button>
                  );
                })}
              </Card>

              {/* Popular Questions */}
              <h2 className="text-sm font-medium text-muted-foreground mt-6 mb-3">Popular Questions</h2>
              <Card>
                <Accordion type="single" collapsible className="w-full">
                  {faqItems.slice(0, 5).map((faq, index) => (
                    <AccordionItem key={index} value={`popular-${index}`} className="border-b last:border-b-0">
                      <AccordionTrigger className="px-4 text-left hover:no-underline">
                        <span className="text-sm font-medium">{faq.question}</span>
                      </AccordionTrigger>
                      <AccordionContent className="px-4 pb-4 text-sm text-muted-foreground">
                        {faq.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </Card>
            </>
          ) : (
            <>
              {/* FAQs for selected category or search results */}
              {selectedCategory && searchQuery === "" && (
                <Card className="p-4 mb-4 flex items-center gap-3 bg-primary/5">
                  {selectedCategoryData && (
                    <>
                      <selectedCategoryData.icon className="h-5 w-5 text-primary" />
                      <p className="text-sm text-muted-foreground">{selectedCategoryData.description}</p>
                    </>
                  )}
                </Card>
              )}

              {filteredFaqs.length > 0 ? (
                <Card>
                  <Accordion type="single" collapsible className="w-full">
                    {filteredFaqs.map((faq, index) => (
                      <AccordionItem key={index} value={`faq-${index}`} className="border-b last:border-b-0">
                        <AccordionTrigger className="px-4 text-left hover:no-underline">
                          <span className="text-sm font-medium">{faq.question}</span>
                        </AccordionTrigger>
                        <AccordionContent className="px-4 pb-4 text-sm text-muted-foreground">
                          {faq.answer}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </Card>
              ) : (
                <Card className="p-8 text-center">
                  <CircleHelp className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                  <h3 className="font-medium mb-1">No results found</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Try a different search term or browse our topics
                  </p>
                  <Button variant="outline" onClick={() => { setSearchQuery(""); setSelectedCategory(null); }}>
                    Browse All Topics
                  </Button>
                </Card>
              )}

              {/* Still need help? */}
              <Card className="p-6 mt-6">
                <h3 className="font-semibold mb-2">Still need help?</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Our support team is available to assist you with any questions.
                </p>
                <Button className="w-full" onClick={() => navigate('/support')}>
                  Contact Support
                </Button>
              </Card>
            </>
          )}
        </main>
      </div>
    </ResponsiveShell>
  );
};

export default Help;

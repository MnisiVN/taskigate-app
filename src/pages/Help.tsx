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
    description: "Learn the basics of using Taskigate",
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
  // Getting Started
  {
    category: "getting-started",
    question: "What is Taskigate?",
    answer: "Taskigate is a platform that connects clients who need tasks done with skilled taskers who can complete them. Whether you need home repairs, cleaning, deliveries, or professional services, Taskigate makes it easy to find verified help."
  },
  {
    category: "getting-started",
    question: "How do I create an account?",
    answer: "You can create an account by tapping 'Sign Up' on the login screen. Enter your email and create a password, or sign up using Google. Once registered, complete your profile to get started."
  },
  {
    category: "getting-started",
    question: "How do I become a Tasker?",
    answer: "To become a tasker, go to your Profile and tap 'Become a Tasker'. You'll need to complete identity verification (KYC), set up your skills, service areas, and availability. Once verified, you can start bidding on tasks."
  },
  {
    category: "getting-started",
    question: "What is KYC verification?",
    answer: "KYC (Know Your Customer) verification confirms your identity. You'll need to upload a valid ID document and take a selfie. This helps keep Taskigate safe and builds trust between users."
  },
  {
    category: "getting-started",
    question: "How do I update my profile?",
    answer: "Go to your Profile tab and tap 'Edit Profile'. You can update your name, photo, bio, location, and other details. A complete profile helps build trust with other users."
  },
  {
    category: "getting-started",
    question: "How do notifications work?",
    answer: "Taskigate sends push notifications for important updates like new bids, messages, and task status changes. You can manage your notification preferences in Settings > Notifications."
  },

  // Payments & Wallet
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
    category: "payments",
    question: "What payment methods are accepted?",
    answer: "Taskigate accepts bank transfers (EFT), instant EFT, and major credit/debit cards. All payments are processed securely through TradeSafe."
  },
  {
    category: "payments",
    question: "Are there any fees?",
    answer: "Taskigate charges a small platform fee on completed tasks. This fee is deducted from the task amount when funds are released. There are no fees for adding funds to your wallet."
  },
  {
    category: "payments",
    question: "How do I view my transaction history?",
    answer: "Go to your Wallet and tap 'Transactions' to see a complete history of all deposits, withdrawals, payments, and earnings with dates and details."
  },

  // Escrow & Security
  {
    category: "escrow",
    question: "What is escrow and how does it protect me?",
    answer: "Escrow is a secure payment system where the client's payment is held by TradeSafe (a trusted third party) until the task is completed satisfactorily. This protects both clients (who only pay for completed work) and taskers (who are guaranteed payment for work done)."
  },
  {
    category: "escrow",
    question: "When are funds released from escrow?",
    answer: "Funds are released when: 1) The tasker marks the task complete and the client approves, or 2) The review period expires without the client raising an issue, or 3) An escalation is resolved in the tasker's favor."
  },
  {
    category: "escrow",
    question: "What is TradeSafe?",
    answer: "TradeSafe is our trusted escrow partner that securely holds funds during a task. They are regulated and ensure that money is only released when both parties are satisfied or after proper resolution."
  },
  {
    category: "escrow",
    question: "Is my payment information secure?",
    answer: "Yes. Taskigate uses bank-level encryption and never stores your full card details. All transactions are processed through TradeSafe's secure payment infrastructure."
  },
  {
    category: "escrow",
    question: "What happens if a task is cancelled?",
    answer: "If a task is cancelled before work begins, funds in escrow are refunded to the client. If work has started, the resolution depends on the circumstances and may be handled through our escalation process."
  },

  // For Taskers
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
    category: "taskers",
    question: "How do I set my service areas?",
    answer: "Go to Profile > Service Areas to add locations where you offer your services. You can set different rates for different areas and specify which services you provide in each location."
  },
  {
    category: "taskers",
    question: "What are tasker tiers?",
    answer: "Taskigate has a tier system (Bronze, Silver, Gold, Platinum) based on your performance. Higher tiers unlock benefits like priority in search results, lower fees, and exclusive task access. Complete more tasks and maintain high ratings to level up."
  },
  {
    category: "taskers",
    question: "How do ratings work?",
    answer: "After each completed task, clients can rate you from 1-5 stars and leave a review. Your overall rating is an average of all your reviews. Maintain high ratings to attract more clients and unlock tier benefits."
  },
  {
    category: "taskers",
    question: "Can I withdraw a bid?",
    answer: "Yes, you can withdraw a pending bid at any time before it's accepted. Go to the task details and tap 'Withdraw Bid'. Note that frequently withdrawing bids may affect your performance metrics."
  },

  // For Clients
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
    category: "clients",
    question: "Can I cancel a task?",
    answer: "Yes, you can cancel a task at any time before work begins. If escrow has been funded, you'll receive a full refund. If work has started, cancellation may require mutual agreement or escalation."
  },
  {
    category: "clients",
    question: "How do I communicate with my tasker?",
    answer: "Once a bid is accepted, you can message your tasker directly through the in-app messaging on the task details page. Keep all communication within the app for your protection."
  },
  {
    category: "clients",
    question: "Can I invite a specific tasker to bid?",
    answer: "Yes! If you've worked with a tasker before or found one you like, you can invite them to bid on your task. On the task details, tap 'Invite Tasker' and select from your favorites or recent taskers."
  },
  {
    category: "clients",
    question: "How do I leave a review?",
    answer: "After a task is completed, you'll be prompted to rate and review your tasker. You can also leave a review later from the completed task details or your task history."
  },

  // Issues & Escalations
  {
    category: "issues",
    question: "How do I raise an issue with a task?",
    answer: "On the task details page, tap 'Raise Issue'. Select the type of issue, provide details and evidence, and submit. The tasker will be notified and have a chance to respond. If you can't resolve it together, you can escalate to our team."
  },
  {
    category: "issues",
    question: "What types of issues can I report?",
    answer: "You can report issues like: work not matching description, incomplete work, quality concerns, no-show, communication problems, or any other concerns about the task."
  },
  {
    category: "issues",
    question: "What is an escalation?",
    answer: "An escalation occurs when you and the other party cannot resolve an issue directly. Our support team steps in to review the case and make a fair decision based on the evidence provided."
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
  {
    category: "issues",
    question: "How long does escalation resolution take?",
    answer: "Most escalations are resolved within 3-5 business days. Complex cases may take longer. You'll receive updates via notifications and can check the status on the task details page."
  },
  {
    category: "issues",
    question: "Can I appeal an escalation decision?",
    answer: "If you believe the decision was incorrect, you can contact support within 7 days with additional evidence. Our team will review the case again and may revise the decision if warranted."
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
        {/* Mobile Header */}
        <div className="bg-primary text-primary-foreground sticky top-0 z-10 lg:hidden">
          <div className="flex items-center gap-2 px-4 py-3">
            <Button
              variant="outline"
              size="icon"
              onClick={() => selectedCategory ? setSelectedCategory(null) : navigate('/profile')}
              className="h-10 w-10 border-primary-foreground/30 bg-primary/20 text-primary-foreground hover:bg-primary/40"
            >
              <ArrowLeft className="h-6 w-6" />
            </Button>
            <span className="text-base font-semibold">
              {selectedCategory ? selectedCategoryData?.title : "Help Center"}
            </span>
          </div>
        </div>

        <div className="max-w-2xl mx-auto p-4 pb-24">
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

          {!selectedCategory ? (
            <>
              {/* Search */}
              <div className="relative mb-6">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search for help..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              {searchQuery ? (
                // Search Results
                filteredFaqs.length > 0 ? (
                  <Card className="p-4">
                    <p className="text-sm text-muted-foreground mb-3">
                      {filteredFaqs.length} result{filteredFaqs.length !== 1 ? 's' : ''} found
                    </p>
                    <Accordion type="single" collapsible className="space-y-2">
                      {filteredFaqs.map((faq, index) => (
                        <AccordionItem key={index} value={`faq-${index}`} className="border rounded-lg px-4">
                          <AccordionTrigger className="text-left text-sm font-medium py-3">
                            {faq.question}
                          </AccordionTrigger>
                          <AccordionContent className="text-sm text-muted-foreground pb-3">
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
                )
              ) : (
                <>
                  {/* Quick Actions */}
                  <div className="mb-6">
                    <Button 
                      variant="outline" 
                      className="w-full h-auto py-4 flex items-center justify-center gap-2"
                      onClick={() => navigate('/support')}
                    >
                      <MessageSquare className="h-5 w-5 text-primary" />
                      <span className="text-sm">Contact Support</span>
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
                </>
              )}
            </>
          ) : (
            // Category Detail View
            <Card className="p-4">
              <Accordion type="single" collapsible className="space-y-2">
                {filteredFaqs.map((faq, index) => (
                  <AccordionItem key={index} value={`faq-${index}`} className="border rounded-lg px-4">
                    <AccordionTrigger className="text-left text-sm font-medium py-3">
                      {faq.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-sm text-muted-foreground pb-3">
                      {faq.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </Card>
          )}
        </div>
      </div>
    </ResponsiveShell>
  );
};

export default Help;

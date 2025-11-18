import { BottomNav } from "@/components/BottomNav";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Search, HelpCircle, MessageCircle, Mail, Phone } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState } from "react";

const Help = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  const faqs = [
    {
      question: "How do I post a task?",
      answer: "Click the 'Post Task' button on the home screen, fill in the details, and submit.",
      category: "Getting Started"
    },
    {
      question: "How does payment work?",
      answer: "Funds are held in escrow until the task is completed and approved by you.",
      category: "Payments"
    },
    {
      question: "How do I become a tasker?",
      answer: "Complete the tasker onboarding process from your profile settings.",
      category: "Taskers"
    },
    {
      question: "What if I have a dispute?",
      answer: "You can open a dispute from the task details page. Our support team will review it.",
      category: "Support"
    }
  ];

  const filteredFaqs = faqs.filter(faq =>
    faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
    faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <div className="max-w-2xl mx-auto px-4 py-6">
        <div className="mb-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/profile")}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Profile
          </Button>
          <h1 className="text-2xl font-bold mb-2">Help Center</h1>
          <p className="text-muted-foreground">Find answers and get support</p>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search for help..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Contact Options */}
        <div className="grid gap-4 mb-6">
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <MessageCircle className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold">Live Chat</h3>
                <p className="text-sm text-muted-foreground">Get instant help</p>
              </div>
              <Button variant="outline" size="sm">Chat</Button>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <Mail className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold">Email Support</h3>
                <p className="text-sm text-muted-foreground">support@taskable.com</p>
              </div>
              <Button variant="outline" size="sm">Email</Button>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <Phone className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold">Phone Support</h3>
                <p className="text-sm text-muted-foreground">+27 123 456 789</p>
              </div>
              <Button variant="outline" size="sm">Call</Button>
            </div>
          </Card>
        </div>

        {/* FAQs */}
        <div className="mb-6">
          <h2 className="text-xl font-bold mb-4">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {filteredFaqs.length > 0 ? (
              filteredFaqs.map((faq, index) => (
                <Card key={index} className="p-4">
                  <div className="flex items-start gap-3">
                    <HelpCircle className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <h3 className="font-semibold mb-1">{faq.question}</h3>
                      <p className="text-sm text-muted-foreground mb-2">{faq.answer}</p>
                      <span className="text-xs text-primary">{faq.category}</span>
                    </div>
                  </div>
                </Card>
              ))
            ) : (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground">No results found for "{searchQuery}"</p>
              </Card>
            )}
          </div>
        </div>
      </div>
      <BottomNav />
    </div>
  );
};

export default Help;

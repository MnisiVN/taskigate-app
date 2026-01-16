import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Mail, 
  Phone, 
  HelpCircle, 
  ArrowLeft, 
  Send,
  CheckCircle,
  Clock,
  MessageSquare
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ResponsiveShell } from "@/components/layout/ResponsiveShell";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const issueCategories = [
  { value: "general", label: "General Inquiry" },
  { value: "payment", label: "Payment Issue" },
  { value: "task", label: "Task Related" },
  { value: "account", label: "Account & Profile" },
  { value: "technical", label: "Technical Problem" },
  { value: "feedback", label: "Feedback & Suggestions" },
  { value: "other", label: "Other" },
];

const Support = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: user?.email || "",
    category: "",
    subject: "",
    message: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.category || !formData.subject || !formData.message) {
      toast.error("Please fill in all required fields");
      return;
    }

    setIsSubmitting(true);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    setIsSubmitting(false);
    setSubmitted(true);
    toast.success("Your message has been sent!");
  };

  const handleEmailClick = () => {
    window.location.href = "mailto:support@taskigate.co.za";
  };

  const handlePhoneClick = () => {
    window.location.href = "tel:+27100000000";
  };

  const handleHelpCenterClick = () => {
    navigate("/help");
  };

  if (submitted) {
    return (
      <ResponsiveShell hideBottomNav>
        <div className="min-h-screen bg-background">
          {/* Mobile Header */}
          <div className="bg-primary text-primary-foreground sticky top-0 z-10 lg:hidden">
            <div className="flex items-center gap-2 px-4 py-3">
              <Button
                variant="outline"
                size="icon"
                onClick={() => navigate('/profile')}
                className="h-10 w-10 border-primary-foreground/30 bg-primary/20 text-primary-foreground hover:bg-primary/40"
              >
                <ArrowLeft className="h-6 w-6" />
              </Button>
              <span className="text-base font-semibold">Support</span>
            </div>
          </div>

          <div className="max-w-2xl mx-auto p-4">
            {/* Desktop Header */}
            <div className="hidden lg:flex items-center gap-3 mb-6">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate('/profile')}
                className="shrink-0"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <h1 className="text-2xl font-bold">Support</h1>
            </div>

            <Card className="p-8 text-center">
              <div className="h-16 w-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="h-8 w-8 text-green-600 dark:text-green-400" />
              </div>
              <h2 className="text-xl font-semibold mb-2">Message Sent!</h2>
              <p className="text-muted-foreground mb-6">
                Thank you for contacting us. Our support team will review your message and get back to you within 24-48 hours.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button variant="outline" onClick={() => { setSubmitted(false); setShowForm(false); setFormData({ name: "", email: user?.email || "", category: "", subject: "", message: "" }); }}>
                  Send Another Message
                </Button>
                <Button onClick={() => navigate('/help')}>
                  Browse Help Center
                </Button>
              </div>
            </Card>
          </div>
        </div>
      </ResponsiveShell>
    );
  }

  return (
    <ResponsiveShell hideBottomNav>
      <div className="min-h-screen bg-background">
        {/* Mobile Header */}
        <div className="bg-primary text-primary-foreground sticky top-0 z-10 lg:hidden">
          <div className="flex items-center gap-2 px-4 py-3">
            <Button
              variant="outline"
              size="icon"
              onClick={() => showForm ? setShowForm(false) : navigate('/profile')}
              className="h-10 w-10 border-primary-foreground/30 bg-primary/20 text-primary-foreground hover:bg-primary/40"
            >
              <ArrowLeft className="h-6 w-6" />
            </Button>
            <span className="text-base font-semibold">
              {showForm ? "Contact Support" : "Support"}
            </span>
          </div>
        </div>
        
        <main className="max-w-2xl mx-auto p-4 pb-24">
          {/* Desktop Header */}
          <div className="hidden lg:flex items-center gap-3 mb-6">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => showForm ? setShowForm(false) : navigate('/profile')}
              className="shrink-0"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-2xl font-bold">
              {showForm ? "Contact Support" : "Support"}
            </h1>
          </div>

          {!showForm ? (
            <>
              {/* Contact Options */}
              <Card className="divide-y mb-6">
                <button 
                  onClick={handleEmailClick}
                  className="w-full p-4 flex items-center gap-4 hover:bg-accent/5 transition-colors text-left"
                >
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Mail className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">Email Support</p>
                    <p className="text-sm text-muted-foreground">support@taskigate.co.za</p>
                  </div>
                </button>

                <button 
                  onClick={handlePhoneClick}
                  className="w-full p-4 flex items-center gap-4 hover:bg-accent/5 transition-colors text-left"
                >
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Phone className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">Phone Support</p>
                    <p className="text-sm text-muted-foreground">+27 10 000 0000</p>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span>Mon-Fri, 9AM-5PM</span>
                  </div>
                </button>

                <button 
                  onClick={handleHelpCenterClick}
                  className="w-full p-4 flex items-center gap-4 hover:bg-accent/5 transition-colors text-left"
                >
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <HelpCircle className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">Help Center</p>
                    <p className="text-sm text-muted-foreground">Browse FAQs and guides</p>
                  </div>
                </button>
              </Card>

              {/* Contact Form CTA */}
              <Card className="p-6">
                <div className="flex items-start gap-4">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <MessageSquare className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold mb-1">Send us a message</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Fill out our contact form and we'll get back to you within 24-48 hours.
                    </p>
                    <Button onClick={() => setShowForm(true)} className="w-full sm:w-auto">
                      <Send className="h-4 w-4 mr-2" />
                      Contact Support
                    </Button>
                  </div>
                </div>
              </Card>

              {/* Response Time Info */}
              <div className="mt-6 p-4 bg-muted/50 rounded-lg">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  <span>Average response time: <strong className="text-foreground">Within 24 hours</strong></span>
                </div>
              </div>
            </>
          ) : (
            /* Contact Form */
            <Card className="p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Your Name</Label>
                    <Input
                      id="name"
                      placeholder="Enter your name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="Enter your email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">Category *</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) => setFormData({ ...formData, category: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {issueCategories.map((cat) => (
                        <SelectItem key={cat.value} value={cat.value}>
                          {cat.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="subject">Subject *</Label>
                  <Input
                    id="subject"
                    placeholder="Brief description of your inquiry"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="message">Message *</Label>
                  <Textarea
                    id="message"
                    placeholder="Please describe your issue or question in detail..."
                    rows={5}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  />
                </div>

                <div className="pt-2">
                  <Button type="submit" className="w-full" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <div className="h-4 w-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-2" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4 mr-2" />
                        Send Message
                      </>
                    )}
                  </Button>
                </div>

                <p className="text-xs text-muted-foreground text-center">
                  By submitting this form, you agree to our terms of service and privacy policy.
                </p>
              </form>
            </Card>
          )}
        </main>
      </div>
    </ResponsiveShell>
  );
};

export default Support;

import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MessageCircle, Mail, Phone, HelpCircle } from "lucide-react";

const Support = () => {
  return (
    <div className="min-h-screen bg-background pb-20">
      <Header />
      
      <main className="container mx-auto px-4 py-6 max-w-2xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground mb-2">Support</h1>
          <p className="text-muted-foreground">We're here to help you</p>
        </div>

        <Card className="divide-y mb-6">
          <button className="w-full p-4 flex items-center gap-4 hover:bg-accent/5 transition-colors text-left">
            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
              <MessageCircle className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <p className="font-medium">Live Chat</p>
              <p className="text-sm text-muted-foreground">Chat with our support team</p>
            </div>
          </button>

          <button className="w-full p-4 flex items-center gap-4 hover:bg-accent/5 transition-colors text-left">
            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Mail className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <p className="font-medium">Email Support</p>
              <p className="text-sm text-muted-foreground">support@taskable.co.za</p>
            </div>
          </button>

          <button className="w-full p-4 flex items-center gap-4 hover:bg-accent/5 transition-colors text-left">
            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Phone className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <p className="font-medium">Phone Support</p>
              <p className="text-sm text-muted-foreground">Available Mon-Fri, 9AM-5PM</p>
            </div>
          </button>

          <button className="w-full p-4 flex items-center gap-4 hover:bg-accent/5 transition-colors text-left">
            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
              <HelpCircle className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <p className="font-medium">Help Center</p>
              <p className="text-sm text-muted-foreground">Browse FAQs and guides</p>
            </div>
          </button>
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold mb-2">Need immediate assistance?</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Our support team is available to help you with any questions or issues.
          </p>
          <Button className="w-full">Contact Support</Button>
        </Card>
      </main>

      <BottomNav />
    </div>
  );
};

export default Support;

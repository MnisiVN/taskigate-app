import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { Card } from "@/components/ui/card";
import { Shield } from "lucide-react";

const Disputes = () => {
  return (
    <div className="min-h-screen bg-background pb-20">
      <Header />
      
      <main className="container mx-auto px-4 py-6 max-w-2xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground mb-2">Disputes</h1>
          <p className="text-muted-foreground">Manage and resolve disputes</p>
        </div>

        <Card className="p-12 text-center">
          <div className="flex justify-center mb-4">
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
              <Shield className="h-8 w-8 text-primary" />
            </div>
          </div>
          <h3 className="text-lg font-semibold mb-2">No Active Disputes</h3>
          <p className="text-muted-foreground">
            All your tasks are running smoothly. Great work!
          </p>
        </Card>
      </main>

      <BottomNav />
    </div>
  );
};

export default Disputes;

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CheckCircle2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import SkillsStep from "@/components/onboarding/SkillsStep";
import PortfolioStep from "@/components/onboarding/PortfolioStep";
import AvailabilityStep from "@/components/onboarding/AvailabilityStep";
import ServiceAreasStep from "@/components/onboarding/ServiceAreasStep";

const STEPS = [
  { id: 1, title: "Select Skills", description: "Choose your areas of expertise" },
  { id: 2, title: "Portfolio", description: "Showcase your work" },
  { id: 3, title: "Availability", description: "Set your working hours" },
  { id: 4, title: "Service Areas", description: "Configure pricing and locations" },
];

export default function TaskerOnboarding() {
  const [currentStep, setCurrentStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { toast } = useToast();

  const handleStepComplete = (stepId: number) => {
    if (!completedSteps.includes(stepId)) {
      setCompletedSteps([...completedSteps, stepId]);
    }
    
    if (stepId < STEPS.length) {
      setCurrentStep(stepId + 1);
    } else {
      // All steps completed
      toast({
        title: "Onboarding Complete!",
        description: "Your tasker profile is now ready. Start making offers on tasks!",
      });
      navigate("/discover");
    }
  };

  const handleSkip = () => {
    if (currentStep < STEPS.length) {
      setCurrentStep(currentStep + 1);
    } else {
      navigate("/discover");
    }
  };

  const progress = (completedSteps.length / STEPS.length) * 100;

  if (!user || profile?.role !== 'tasker') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <p className="text-muted-foreground">
              This page is only accessible to taskers.
            </p>
            <Button onClick={() => navigate("/")} className="mt-4">
              Go Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border bg-card">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <h1 className="text-2xl font-bold mb-2">Complete Your Tasker Profile</h1>
          <p className="text-muted-foreground mb-4">
            Set up your profile to start receiving task opportunities
          </p>
          <Progress value={progress} className="h-2" />
          <div className="flex justify-between mt-2">
            {STEPS.map((step) => (
              <div
                key={step.id}
                className={`flex items-center gap-2 text-sm ${
                  completedSteps.includes(step.id)
                    ? "text-primary"
                    : currentStep === step.id
                    ? "text-foreground font-medium"
                    : "text-muted-foreground"
                }`}
              >
                {completedSteps.includes(step.id) && (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                <span className="hidden sm:inline">{step.title}</span>
                <span className="sm:hidden">{step.id}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Card>
          <CardContent className="pt-6">
            <div className="mb-6">
              <h2 className="text-xl font-semibold mb-2">
                {STEPS[currentStep - 1].title}
              </h2>
              <p className="text-muted-foreground">
                {STEPS[currentStep - 1].description}
              </p>
            </div>

            {currentStep === 1 && (
              <SkillsStep
                userId={user.id}
                onComplete={() => handleStepComplete(1)}
                onSkip={handleSkip}
              />
            )}
            {currentStep === 2 && (
              <PortfolioStep
                userId={user.id}
                onComplete={() => handleStepComplete(2)}
                onSkip={handleSkip}
              />
            )}
            {currentStep === 3 && (
              <AvailabilityStep
                userId={user.id}
                onComplete={() => handleStepComplete(3)}
                onSkip={handleSkip}
              />
            )}
            {currentStep === 4 && (
              <ServiceAreasStep
                userId={user.id}
                onComplete={() => handleStepComplete(4)}
                onSkip={handleSkip}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { 
  Briefcase, 
  Shield, 
  Star, 
  Wallet, 
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  Sparkles
} from 'lucide-react';

// Import TaskTiger mascots
import tasktigerWelcome from '@/assets/mascot/tasktiger-welcome.png';
import tasktigerMain from '@/assets/mascot/tasktiger-main.png';
import tasktigerSuccess from '@/assets/mascot/tasktiger-success.png';

interface OnboardingWalkthroughProps {
  onComplete: () => void;
}

const steps = [
  {
    icon: Sparkles,
    mascot: tasktigerWelcome,
    title: "Welcome to Taskigate",
    description: "South Africa's trusted marketplace connecting clients with skilled taskers. Let's show you around!",
    color: "bg-primary",
    iconColor: "text-primary"
  },
  {
    icon: Briefcase,
    mascot: tasktigerMain,
    title: "Post or Find Tasks",
    description: "Need help? Post a task and receive bids from verified taskers. Looking for work? Browse available tasks and submit competitive bids.",
    color: "bg-blue-500",
    iconColor: "text-blue-500"
  },
  {
    icon: Shield,
    mascot: tasktigerMain,
    title: "Secure Payments",
    description: "Your money is protected with TradeSafe escrow. Funds are only released when you're satisfied with the completed work.",
    color: "bg-emerald-500",
    iconColor: "text-emerald-500"
  },
  {
    icon: Star,
    mascot: tasktigerMain,
    title: "Build Your Reputation",
    description: "Earn ratings and reviews to build trust. Top performers unlock lower fees and exclusive benefits through our tier system.",
    color: "bg-amber-500",
    iconColor: "text-amber-500"
  },
  {
    icon: Wallet,
    mascot: tasktigerMain,
    title: "Manage Your Wallet",
    description: "Add funds, track earnings, and withdraw securely. All your financial activity in one place with full transparency.",
    color: "bg-purple-500",
    iconColor: "text-purple-500"
  },
  {
    icon: CheckCircle,
    mascot: tasktigerSuccess,
    title: "You're All Set!",
    description: "Start by posting your first task or browsing available opportunities. We're here to help you succeed!",
    color: "bg-success",
    iconColor: "text-success"
  }
];

export function OnboardingWalkthrough({ onComplete }: OnboardingWalkthroughProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const isLastStep = currentStep === steps.length - 1;
  const isFirstStep = currentStep === 0;

  const handleNext = () => {
    if (isLastStep) {
      onComplete();
    } else {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (!isFirstStep) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleSkip = () => {
    onComplete();
  };

  const step = steps[currentStep];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className="w-full max-w-md bg-card rounded-2xl shadow-2xl overflow-hidden"
      >
        {/* Progress bar */}
        <div className="h-1 bg-muted">
          <motion.div
            className="h-full bg-primary"
            initial={{ width: 0 }}
            animate={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>

        <div className="p-6">
          {/* Skip button */}
          {!isLastStep && (
            <div className="flex justify-end mb-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSkip}
                className="text-muted-foreground text-xs"
              >
                Skip tour
              </Button>
            </div>
          )}

          {/* Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="text-center"
            >
              {/* TaskTiger Mascot */}
              <div className="flex justify-center mb-6">
                <motion.img 
                  src={step.mascot} 
                  alt="TaskTiger"
                  className="w-28 h-28 object-contain drop-shadow-lg"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.1, duration: 0.3 }}
                />
              </div>

              {/* Title */}
              <h2 className="text-xl font-bold text-foreground mb-3">
                {step.title}
              </h2>

              {/* Description */}
              <p className="text-muted-foreground text-sm leading-relaxed mb-8">
                {step.description}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Step indicators */}
          <div className="flex justify-center gap-2 mb-6">
            {steps.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentStep(index)}
                className={`w-2 h-2 rounded-full transition-all duration-300 ${
                  index === currentStep 
                    ? 'w-6 bg-primary' 
                    : index < currentStep 
                      ? 'bg-primary/50' 
                      : 'bg-muted-foreground/30'
                }`}
              />
            ))}
          </div>

          {/* Navigation buttons */}
          <div className="flex gap-3">
            {!isFirstStep && (
              <Button
                variant="outline"
                onClick={handlePrev}
                className="flex-1 rounded-full"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
            )}
            <Button
              onClick={handleNext}
              className={`flex-1 rounded-full ${isFirstStep ? 'w-full' : ''}`}
            >
              {isLastStep ? (
                <>
                  Get Started
                  <Sparkles className="w-4 h-4 ml-2" />
                </>
              ) : (
                <>
                  Next
                  <ArrowRight className="w-4 h-4 ml-2" />
                </>
              )}
            </Button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

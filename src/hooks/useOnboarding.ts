import { useState, useEffect } from 'react';

const ONBOARDING_KEY = 'taskigate_onboarding_completed';

export function useOnboarding(profileCreatedAt?: string) {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!profileCreatedAt) {
      setIsLoading(false);
      return;
    }

    const completed = localStorage.getItem(ONBOARDING_KEY);
    
    // Only show onboarding for accounts created in the last hour
    const accountAge = Date.now() - new Date(profileCreatedAt).getTime();
    const oneHourMs = 60 * 60 * 1000;
    const isNewAccount = accountAge < oneHourMs;
    
    if (!completed && isNewAccount) {
      setShowOnboarding(true);
    }
    setIsLoading(false);
  }, [profileCreatedAt]);

  const completeOnboarding = () => {
    localStorage.setItem(ONBOARDING_KEY, 'true');
    setShowOnboarding(false);
  };

  const resetOnboarding = () => {
    localStorage.removeItem(ONBOARDING_KEY);
    setShowOnboarding(true);
  };

  return {
    showOnboarding,
    isLoading,
    completeOnboarding,
    resetOnboarding,
  };
}

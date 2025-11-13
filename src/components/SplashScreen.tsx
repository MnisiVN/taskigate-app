import { useEffect, useState } from "react";

interface SplashScreenProps {
  isAppReady: boolean;
}

export const SplashScreen = ({ isAppReady }: SplashScreenProps) => {
  const [shouldHide, setShouldHide] = useState(false);

  useEffect(() => {
    if (isAppReady) {
      // Add a minimum display time of 800ms for better UX
      const minDisplayTimer = setTimeout(() => {
        setShouldHide(true);
        // Remove the initial splash from DOM
        const initialSplash = document.getElementById('initial-splash');
        if (initialSplash) {
          initialSplash.remove();
        }
      }, 800);

      return () => clearTimeout(minDisplayTimer);
    }
  }, [isAppReady]);

  if (shouldHide) {
    return null;
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-primary transition-opacity duration-300 ${
        isAppReady ? "opacity-0" : "opacity-100"
      }`}
    >
      <div className="flex flex-col items-center space-y-6 animate-in fade-in zoom-in duration-500">
        <div className="relative">
          <div className="absolute inset-0 bg-primary/20 blur-3xl rounded-full animate-pulse" />
          <img
            src="/pwa-512x512.png"
            alt="Taskigate"
            className="w-32 h-32 relative z-10 drop-shadow-2xl"
          />
        </div>
        <h1 className="text-4xl font-bold text-white drop-shadow-lg">
          Taskigate
        </h1>
        <div className="flex space-x-2">
          <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
          <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
          <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
        </div>
      </div>
    </div>
  );
};

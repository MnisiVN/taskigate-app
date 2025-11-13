import { createRoot } from "react-dom/client";
import { useState, useEffect } from "react";
import App from "./App.tsx";
import "./index.css";
import { registerSW } from 'virtual:pwa-register';
import { SplashScreen } from "./components/SplashScreen";

// Register service worker
const updateSW = registerSW({
  onNeedRefresh() {
    if (confirm('New content available. Reload?')) {
      updateSW(true);
    }
  },
  onOfflineReady() {
    console.log('App ready to work offline');
  },
});

const Root = () => {
  const [isAppReady, setIsAppReady] = useState(false);

  useEffect(() => {
    // Wait for DOM content to be loaded
    if (document.readyState === 'complete') {
      setIsAppReady(true);
    } else {
      window.addEventListener('load', () => setIsAppReady(true));
      return () => window.removeEventListener('load', () => setIsAppReady(true));
    }
  }, []);

  return (
    <>
      {!isAppReady && <SplashScreen isAppReady={isAppReady} />}
      <App />
    </>
  );
};

createRoot(document.getElementById("root")!).render(<Root />);

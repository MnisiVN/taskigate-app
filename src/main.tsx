import { createRoot } from "react-dom/client";
import { useState } from "react";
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
  const [showSplash, setShowSplash] = useState(true);

  if (showSplash) {
    return <SplashScreen onLoadComplete={() => setShowSplash(false)} />;
  }

  return <App />;
};

createRoot(document.getElementById("root")!).render(<Root />);

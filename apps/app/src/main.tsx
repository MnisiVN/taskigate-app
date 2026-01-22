import React from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import { AppClient } from "@/app/AppClient";
import "@/index.css";

const updateSW = registerSW({
  onNeedRefresh() {
    if (confirm("New content available. Reload?")) {
      updateSW(true);
    }
  },
  onOfflineReady() {
    console.log("App ready to work offline");
  },
});

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.addEventListener("message", (event) => {
    if (event.data && event.data.type === "NOTIFICATION_CLICK") {
      console.log("[App] Notification click received:", event.data);
      if (event.data.url) {
        window.location.href = event.data.url;
      }
    }
  });
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AppClient />
  </React.StrictMode>
);

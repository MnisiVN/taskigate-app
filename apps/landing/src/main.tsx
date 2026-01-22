import React from "react";
import { createRoot } from "react-dom/client";
import { AppLanding } from "@/app/AppLanding";
import "@/index.css";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AppLanding />
  </React.StrictMode>
);

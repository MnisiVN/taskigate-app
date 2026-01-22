import React, { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ScrollToTop } from "@/components/ScrollToTop";
import { RouteAwareSkeleton } from "@/components/skeletons/RouteAwareSkeleton";
import { AppProviders } from "@/app/AppProviders";

const Landing = lazy(() => import("@/pages/Landing"));
const About = lazy(() => import("@/pages/About"));
const Terms = lazy(() => import("@/pages/Terms"));
const Privacy = lazy(() => import("@/pages/Privacy"));
const Contact = lazy(() => import("@/pages/Contact"));
const FAQ = lazy(() => import("@/pages/FAQ"));

const LandingFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
  </div>
);

export const AppLanding: React.FC = () => (
  <AppProviders>
    <BrowserRouter>
      <ScrollToTop />
      <Suspense
        fallback={
          <>
            <div className="hidden lg:flex">
              <LandingFallback />
            </div>
            <div className="lg:hidden">
              <RouteAwareSkeleton />
            </div>
          </>
        }
      >
        <Routes>
          <Route path="/" element={<Navigate to="/landing" replace />} />
          <Route path="/landing" element={<Landing />} />
          <Route path="/landing/about" element={<About />} />
          <Route path="/landing/terms" element={<Terms />} />
          <Route path="/landing/privacy" element={<Privacy />} />
          <Route path="/landing/contact" element={<Contact />} />
          <Route path="/landing/faq" element={<FAQ />} />
          <Route path="*" element={<Navigate to="/landing" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  </AppProviders>
);

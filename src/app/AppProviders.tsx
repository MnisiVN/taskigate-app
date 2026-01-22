import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { AuthProvider } from "@/contexts/AuthContext";
import { FormModeProvider } from "@/contexts/FormModeContext";
import { CACHE_DEFAULT } from "@/lib/cacheConfig";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      ...CACHE_DEFAULT,
      refetchOnWindowFocus: false,
      networkMode: "offlineFirst",
    },
  },
});

type AppProvidersProps = {
  children: React.ReactNode;
  enableAuth?: boolean;
  enableFormMode?: boolean;
};

export const AppProviders = ({
  children,
  enableAuth = false,
  enableFormMode = false,
}: AppProvidersProps) => {
  const content = enableAuth ? (
    <AuthProvider>
      {enableFormMode ? <FormModeProvider>{children}</FormModeProvider> : children}
    </AuthProvider>
  ) : (
    children
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        <TooltipProvider>
          {content}
          <Toaster />
          <Sonner />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

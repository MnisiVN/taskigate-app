// Supabase client configuration
// Reads from environment variables with fallback to defaults for Lovable preview
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "https://vqtztogfvdelxgdbeepk.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxdHp0b2dmdmRlbHhnZGJlZXBrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIxNTY0MjIsImV4cCI6MjA3NzczMjQyMn0.dVlPJcdaKA9qi5z5RXPZ4Hk-n7xIfDRmQ2_Y7_5LzUY";

// Import the supabase client like this:
// import { supabase } from "@/integrations/supabase/client";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storage: localStorage,
    persistSession: true,
    autoRefreshToken: true,
  }
});

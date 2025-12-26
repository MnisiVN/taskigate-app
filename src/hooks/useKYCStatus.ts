import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export const useKYCStatus = () => {
  const [status, setStatus] = useState<string>("unverified");
  const [loading, setLoading] = useState(true);

  const fetchStatus = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("kyc_status")
        .eq("user_id", user.id)
        .single();

      if (profile) {
        setStatus(profile.kyc_status || "unverified");
      }
    } catch (error) {
      console.error("Error fetching KYC status:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  return {
    status,
    loading,
    refetch: fetchStatus,
  };
};

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useAppDownloads() {
  return useQuery({
    queryKey: ["app-downloads"],
    queryFn: async () => {
      const { data, error } = await supabase.from("app_downloads").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    staleTime: 0,
  });
}

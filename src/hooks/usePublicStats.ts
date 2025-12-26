import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface PublicStats {
  total_users: number;
  total_bios_generated: number;
  total_platforms: number;
  total_published_statuses: number;
}

export const usePublicStats = () => {
  return useQuery({
    queryKey: ["public-stats"],
    queryFn: async (): Promise<PublicStats> => {
      const { data, error } = await supabase.rpc("get_public_stats");
      
      if (error) {
        console.error("Error fetching stats:", error);
        // Return default values if error
        return {
          total_users: 0,
          total_bios_generated: 0,
          total_platforms: 16,
          total_published_statuses: 0
        };
      }
      
      const result = data as unknown as PublicStats;
      return result;
    },
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
    refetchOnWindowFocus: false,
  });
};

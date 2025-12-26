import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface Platform {
  id: string;
  name: string;
  label: string;
  icon: string | null;
  is_active: boolean;
  sort_order: number;
}

interface Mood {
  id: string;
  name: string;
  label: string;
  description: string | null;
  emoji: string | null;
  platform_id: string | null;
  is_active: boolean;
  sort_order: number;
}

export function usePlatforms() {
  return useQuery({
    queryKey: ["platforms"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("platforms")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data as Platform[];
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useMoods() {
  return useQuery({
    queryKey: ["moods"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("moods")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data as Mood[];
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useMoodsByPlatform(platformName: string) {
  return useQuery({
    queryKey: ["moods", platformName],
    queryFn: async () => {
      // First get the platform ID
      const { data: platform, error: platformError } = await supabase
        .from("platforms")
        .select("id")
        .eq("name", platformName)
        .eq("is_active", true)
        .maybeSingle();
      
      if (platformError) throw platformError;
      if (!platform) return [];

      // Then get moods for that platform
      const { data: moods, error: moodsError } = await supabase
        .from("moods")
        .select("*")
        .eq("platform_id", platform.id)
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      
      if (moodsError) throw moodsError;
      return moods as Mood[];
    },
    staleTime: 5 * 60 * 1000,
    enabled: !!platformName,
  });
}

export function useMoodsByPlatformId(platformId: string | null) {
  return useQuery({
    queryKey: ["moods-by-platform-id", platformId],
    queryFn: async () => {
      if (!platformId) return [];
      
      const { data, error } = await supabase
        .from("moods")
        .select("*")
        .eq("platform_id", platformId)
        .order("sort_order", { ascending: true });
      
      if (error) throw error;
      return data as Mood[];
    },
    staleTime: 5 * 60 * 1000,
    enabled: !!platformId,
  });
}

export function usePlatformsAndMoods() {
  const platforms = usePlatforms();
  const moods = useMoods();

  return {
    platforms: platforms.data || [],
    moods: moods.data || [],
    isLoading: platforms.isLoading || moods.isLoading,
    isError: platforms.isError || moods.isError,
  };
}

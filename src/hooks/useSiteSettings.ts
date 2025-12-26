import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface SiteSetting {
  id: string;
  setting_key: string;
  setting_value: string | null;
  setting_type: string;
  setting_group: string;
  label: string;
  description: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export const useSiteSettings = () => {
  return useQuery({
    queryKey: ['site-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('site_settings')
        .select('*')
        .order('setting_group')
        .order('sort_order');
      
      if (error) throw error;
      return data as SiteSetting[];
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useSiteSettingsByGroup = (group: string) => {
  return useQuery({
    queryKey: ['site-settings', group],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('site_settings')
        .select('*')
        .eq('setting_group', group)
        .order('sort_order');
      
      if (error) throw error;
      return data as SiteSetting[];
    },
    staleTime: 1000 * 60 * 5,
  });
};

export const useSiteSetting = (key: string) => {
  const { data: settings } = useSiteSettings();
  return settings?.find(s => s.setting_key === key)?.setting_value || null;
};

export const useUpdateSiteSetting = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ key, value }: { key: string; value: string }) => {
      const { error } = await supabase
        .from('site_settings')
        .update({ setting_value: value })
        .eq('setting_key', key);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['site-settings'] });
      toast.success('সেটিং আপডেট হয়েছে');
    },
    onError: (error) => {
      toast.error('সেটিং আপডেট করতে সমস্যা হয়েছে');
      console.error(error);
    },
  });
};

export const useAddSiteSetting = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (setting: Omit<SiteSetting, 'id' | 'created_at' | 'updated_at'>) => {
      const { error } = await supabase
        .from('site_settings')
        .insert(setting);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['site-settings'] });
      toast.success('নতুন সেটিং যোগ হয়েছে');
    },
    onError: (error) => {
      toast.error('সেটিং যোগ করতে সমস্যা হয়েছে');
      console.error(error);
    },
  });
};

export const useDeleteSiteSetting = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (key: string) => {
      const { error } = await supabase
        .from('site_settings')
        .delete()
        .eq('setting_key', key);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['site-settings'] });
      toast.success('সেটিং মুছে ফেলা হয়েছে');
    },
    onError: (error) => {
      toast.error('সেটিং মুছতে সমস্যা হয়েছে');
      console.error(error);
    },
  });
};

// Helper hook to get all settings as a key-value object
export const useSiteSettingsMap = () => {
  const { data: settings, isLoading } = useSiteSettings();
  
  const settingsMap = settings?.reduce((acc, setting) => {
    acc[setting.setting_key] = setting.setting_value || '';
    return acc;
  }, {} as Record<string, string>) || {};
  
  return { settings: settingsMap, isLoading };
};

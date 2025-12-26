import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Users, FileText, Globe, TrendingUp, Save, RefreshCw } from "lucide-react";

interface StatOffset {
  id: string;
  stat_key: string;
  offset_value: number;
  description: string | null;
  created_at: string;
  updated_at: string;
}

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  total_users: Users,
  total_bios_generated: FileText,
  total_platforms: Globe,
  total_published_statuses: TrendingUp,
};

const labelMap: Record<string, string> = {
  total_users: "সক্রিয় ব্যবহারকারী",
  total_bios_generated: "জেনারেটেড বায়ো",
  total_platforms: "সাপোর্টেড প্ল্যাটফর্ম",
  total_published_statuses: "পাবলিশড স্ট্যাটাস",
};

const StatOffsetManager = () => {
  const queryClient = useQueryClient();
  const [editedOffsets, setEditedOffsets] = useState<Record<string, number>>({});

  const { data: offsets, isLoading } = useQuery({
    queryKey: ["stat-offsets"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stat_offsets")
        .select("*")
        .order("stat_key");
      
      if (error) throw error;
      return data as StatOffset[];
    },
  });

  const { data: realStats } = useQuery({
    queryKey: ["real-stats"],
    queryFn: async () => {
      // Get real counts without offsets for display
      const [users, bios, platforms, statuses] = await Promise.all([
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("fallback_usage").select("id", { count: "exact", head: true }),
        supabase.from("platforms").select("id", { count: "exact", head: true }).eq("is_active", true),
        supabase.from("user_statuses").select("id", { count: "exact", head: true }).eq("is_published", true),
      ]);

      return {
        total_users: users.count || 0,
        total_bios_generated: bios.count || 0,
        total_platforms: platforms.count || 0,
        total_published_statuses: statuses.count || 0,
      };
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, offset_value }: { id: string; offset_value: number }) => {
      const { error } = await supabase
        .from("stat_offsets")
        .update({ offset_value })
        .eq("id", id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stat-offsets"] });
      queryClient.invalidateQueries({ queryKey: ["public-stats"] });
      toast.success("অফসেট সফলভাবে আপডেট হয়েছে");
    },
    onError: () => {
      toast.error("অফসেট আপডেট করতে সমস্যা হয়েছে");
    },
  });

  const handleOffsetChange = (statKey: string, value: string) => {
    const numValue = parseInt(value) || 0;
    setEditedOffsets(prev => ({ ...prev, [statKey]: numValue }));
  };

  const handleSave = (offset: StatOffset) => {
    const newValue = editedOffsets[offset.stat_key] ?? offset.offset_value;
    updateMutation.mutate({ id: offset.id, offset_value: newValue });
  };

  const handleSaveAll = () => {
    offsets?.forEach(offset => {
      const newValue = editedOffsets[offset.stat_key];
      if (newValue !== undefined && newValue !== offset.offset_value) {
        updateMutation.mutate({ id: offset.id, offset_value: newValue });
      }
    });
  };

  const handleReset = (offset: StatOffset) => {
    updateMutation.mutate({ id: offset.id, offset_value: 0 });
    setEditedOffsets(prev => ({ ...prev, [offset.stat_key]: 0 }));
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="flex items-center justify-center">
            <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-bengali flex items-center gap-2">
          <TrendingUp className="w-5 h-5" />
          স্ট্যাট অফসেট ম্যানেজমেন্ট
        </CardTitle>
        <CardDescription className="font-bengali">
          হোমপেজে দেখানো সংখ্যাগুলোতে অতিরিক্ত মান যোগ করুন। যখন পর্যাপ্ত ডাটা হবে তখন এগুলো ০ করে দিন।
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2">
          {offsets?.map((offset) => {
            const Icon = iconMap[offset.stat_key] || TrendingUp;
            const currentValue = editedOffsets[offset.stat_key] ?? offset.offset_value;
            const realCount = realStats?.[offset.stat_key as keyof typeof realStats] || 0;
            const total = realCount + currentValue;

            return (
              <div 
                key={offset.id} 
                className="p-4 rounded-lg border bg-card hover:bg-accent/5 transition-colors"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <Icon className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-medium font-bengali">{labelMap[offset.stat_key]}</h4>
                    <p className="text-xs text-muted-foreground font-bengali">
                      {offset.description}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2 text-sm">
                    <div className="p-2 rounded bg-muted/50 text-center">
                      <div className="text-muted-foreground font-bengali text-xs">প্রকৃত</div>
                      <div className="font-bold">{realCount.toLocaleString('bn-BD')}</div>
                    </div>
                    <div className="p-2 rounded bg-primary/10 text-center">
                      <div className="text-muted-foreground font-bengali text-xs">অফসেট</div>
                      <div className="font-bold text-primary">+{currentValue.toLocaleString('bn-BD')}</div>
                    </div>
                    <div className="p-2 rounded bg-green-500/10 text-center">
                      <div className="text-muted-foreground font-bengali text-xs">মোট</div>
                      <div className="font-bold text-green-600">{total.toLocaleString('bn-BD')}</div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <div className="flex-1">
                      <Label htmlFor={offset.stat_key} className="sr-only">
                        অফসেট মান
                      </Label>
                      <Input
                        id={offset.stat_key}
                        type="number"
                        min="0"
                        value={currentValue}
                        onChange={(e) => handleOffsetChange(offset.stat_key, e.target.value)}
                        placeholder="অফসেট মান"
                        className="font-bengali"
                      />
                    </div>
                    <Button
                      size="sm"
                      onClick={() => handleSave(offset)}
                      disabled={updateMutation.isPending}
                    >
                      <Save className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleReset(offset)}
                      disabled={updateMutation.isPending || currentValue === 0}
                    >
                      <RefreshCw className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex justify-end pt-4 border-t">
          <Button 
            onClick={handleSaveAll}
            disabled={updateMutation.isPending}
            className="font-bengali"
          >
            <Save className="w-4 h-4 mr-2" />
            সব সেভ করুন
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default StatOffsetManager;

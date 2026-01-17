import { useState, useRef, lazy, Suspense } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Plus, Edit, Trash2, GripVertical, Layers, Palette, Upload, Link, ChevronUp, ChevronDown, FileText, Save, Loader2, Eye } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import DOMPurify from "dompurify";

// Lazy load advanced editor for content editing
const AdvancedEditor = lazy(() => import("./AdvancedEditor"));

interface Platform {
  id: string;
  name: string;
  label: string;
  icon: string | null;
  og_image: string | null;
  is_active: boolean;
  sort_order: number;
  custom_content: string | null;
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

export function PlatformMoodManager() {
  const normalizeKey = (v: string) => v.trim().toLowerCase().replace(/\s+/g, "-");
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("platforms");
  const [selectedPlatformId, setSelectedPlatformId] = useState<string | null>(null);
  
  // Platform state
  const [platformDialogOpen, setPlatformDialogOpen] = useState(false);
  const [editingPlatform, setEditingPlatform] = useState<Platform | null>(null);
  const [platformForm, setPlatformForm] = useState({ name: "", label: "", icon: "", og_image: "" });
  
  // Mood state
  const [moodDialogOpen, setMoodDialogOpen] = useState(false);
  const [editingMood, setEditingMood] = useState<Mood | null>(null);
  const [moodForm, setMoodForm] = useState({ name: "", label: "", emoji: "✨", description: "" });

  // Content editor state
  const [contentPlatformId, setContentPlatformId] = useState<string | null>(null);
  const [contentEditorValue, setContentEditorValue] = useState("");
  const [isContentSaving, setIsContentSaving] = useState(false);
  const [showContentPreview, setShowContentPreview] = useState(false);

  // Fetch platforms
  const { data: platforms, isLoading: platformsLoading } = useQuery({
    queryKey: ["admin-platforms"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("platforms")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data as Platform[];
    },
  });

  // Fetch moods for selected platform
  const { data: moods, isLoading: moodsLoading } = useQuery({
    queryKey: ["admin-moods", selectedPlatformId],
    queryFn: async () => {
      let query = supabase.from("moods").select("*").order("sort_order", { ascending: true });
      
      if (selectedPlatformId) {
        query = query.eq("platform_id", selectedPlatformId);
      }
      
      const { data, error } = await query;
      if (error) throw error;
      return data as Mood[];
    },
  });

  // Platform mutations
  const createPlatformMutation = useMutation({
    mutationFn: async (data: { name: string; label: string; icon?: string; og_image?: string }) => {
      const maxOrder = platforms?.reduce((max, p) => Math.max(max, p.sort_order), 0) || 0;
      const payload = { ...data, name: normalizeKey(data.name), sort_order: maxOrder + 1 };
      const { error } = await supabase.from("platforms").insert([payload]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-platforms"] });
      queryClient.invalidateQueries({ queryKey: ["platforms"] });
      toast.success("প্ল্যাটফর্ম যোগ হয়েছে!");
      closePlatformDialog();
    },
    onError: (error) => toast.error("ত্রুটি: " + error.message),
  });

  const updatePlatformMutation = useMutation({
    mutationFn: async ({ id, previousName, ...data }: { id: string; previousName: string; name: string; label: string; icon?: string; og_image?: string }) => {
      const nextName = normalizeKey(data.name);
      const { error } = await supabase.from("platforms").update({ ...data, name: nextName }).eq("id", id);
      if (error) throw error;

      // Keep fallback bios in sync with platform key changes
      if (previousName && normalizeKey(previousName) !== nextName) {
        await supabase
          .from("fallback_bios")
          .update({ platform: nextName })
          .ilike("platform", previousName);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-platforms"] });
      queryClient.invalidateQueries({ queryKey: ["platforms"] });
      toast.success("প্ল্যাটফর্ম আপডেট হয়েছে!");
      closePlatformDialog();
    },
    onError: (error) => toast.error("ত্রুটি: " + error.message),
  });

  const togglePlatformMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase.from("platforms").update({ is_active }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-platforms"] });
      queryClient.invalidateQueries({ queryKey: ["platforms"] });
      toast.success("স্ট্যাটাস আপডেট হয়েছে!");
    },
  });

  const deletePlatformMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("platforms").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-platforms"] });
      queryClient.invalidateQueries({ queryKey: ["platforms"] });
      toast.success("প্ল্যাটফর্ম মুছে ফেলা হয়েছে!");
    },
    onError: (error) => toast.error("ত্রুটি: " + error.message),
  });

  // Platform reorder mutation
  const reorderPlatformMutation = useMutation({
    mutationFn: async ({ id, direction }: { id: string; direction: "up" | "down" }) => {
      if (!platforms) return;
      
      const currentIndex = platforms.findIndex(p => p.id === id);
      if (currentIndex === -1) return;
      
      const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
      if (targetIndex < 0 || targetIndex >= platforms.length) return;
      
      const currentPlatform = platforms[currentIndex];
      const targetPlatform = platforms[targetIndex];
      
      // Swap sort_order values
      const { error: error1 } = await supabase
        .from("platforms")
        .update({ sort_order: targetPlatform.sort_order })
        .eq("id", currentPlatform.id);
      if (error1) throw error1;
      
      const { error: error2 } = await supabase
        .from("platforms")
        .update({ sort_order: currentPlatform.sort_order })
        .eq("id", targetPlatform.id);
      if (error2) throw error2;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-platforms"] });
      queryClient.invalidateQueries({ queryKey: ["platforms"] });
    },
    onError: (error) => toast.error("ত্রুটি: " + error.message),
  });

  // Mood mutations
  const createMoodMutation = useMutation({
    mutationFn: async (data: { name: string; label: string; emoji?: string; description?: string; platform_id: string }) => {
      const platformMoods = moods?.filter(m => m.platform_id === data.platform_id) || [];
      const maxOrder = platformMoods.reduce((max, m) => Math.max(max, m.sort_order), 0);
      const payload = { ...data, name: normalizeKey(data.name), sort_order: maxOrder + 1 };
      const { error } = await supabase.from("moods").insert([payload]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-moods"] });
      queryClient.invalidateQueries({ queryKey: ["moods"] });
      toast.success("মুড/টাইপ যোগ হয়েছে!");
      closeMoodDialog();
    },
    onError: (error) => toast.error("ত্রুটি: " + error.message),
  });

  const updateMoodMutation = useMutation({
    mutationFn: async ({ id, previousName, platform_id, ...data }: { id: string; previousName: string; platform_id: string | null; name: string; label: string; emoji?: string; description?: string }) => {
      const nextName = normalizeKey(data.name);
      const { error } = await supabase.from("moods").update({ ...data, name: nextName }).eq("id", id);
      if (error) throw error;

      // Keep fallback bios in sync with mood key changes (scoped to this platform)
      if (platform_id && previousName && normalizeKey(previousName) !== nextName) {
        const { data: p } = await supabase
          .from("platforms")
          .select("name")
          .eq("id", platform_id)
          .maybeSingle();

        const platformName = normalizeKey(p?.name || "");
        if (platformName) {
          await supabase
            .from("fallback_bios")
            .update({ topic: nextName })
            .ilike("platform", platformName)
            .ilike("topic", previousName);
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-moods"] });
      queryClient.invalidateQueries({ queryKey: ["moods"] });
      toast.success("মুড/টাইপ আপডেট হয়েছে!");
      closeMoodDialog();
    },
    onError: (error) => toast.error("ত্রুটি: " + error.message),
  });

  const toggleMoodMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase.from("moods").update({ is_active }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-moods"] });
      queryClient.invalidateQueries({ queryKey: ["moods"] });
      toast.success("স্ট্যাটাস আপডেট হয়েছে!");
    },
  });

  const deleteMoodMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("moods").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-moods"] });
      queryClient.invalidateQueries({ queryKey: ["moods"] });
      toast.success("মুড/টাইপ মুছে ফেলা হয়েছে!");
    },
    onError: (error) => toast.error("ত্রুটি: " + error.message),
  });

  // Mood reorder mutation
  const reorderMoodMutation = useMutation({
    mutationFn: async ({ id, direction }: { id: string; direction: "up" | "down" }) => {
      if (!moods) return;
      
      const currentIndex = moods.findIndex(m => m.id === id);
      if (currentIndex === -1) return;
      
      const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
      if (targetIndex < 0 || targetIndex >= moods.length) return;
      
      const currentMood = moods[currentIndex];
      const targetMood = moods[targetIndex];
      
      // Swap sort_order values
      const { error: error1 } = await supabase
        .from("moods")
        .update({ sort_order: targetMood.sort_order })
        .eq("id", currentMood.id);
      if (error1) throw error1;
      
      const { error: error2 } = await supabase
        .from("moods")
        .update({ sort_order: currentMood.sort_order })
        .eq("id", targetMood.id);
      if (error2) throw error2;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-moods"] });
      queryClient.invalidateQueries({ queryKey: ["moods"] });
    },
    onError: (error) => toast.error("ত্রুটি: " + error.message),
  });

  // Dialog handlers
  const openPlatformDialog = (platform?: Platform) => {
    if (platform) {
      setEditingPlatform(platform);
      setPlatformForm({ 
        name: platform.name, 
        label: platform.label, 
        icon: platform.icon || "",
        og_image: platform.og_image || ""
      });
    } else {
      setEditingPlatform(null);
      setPlatformForm({ name: "", label: "", icon: "", og_image: "" });
    }
    setPlatformDialogOpen(true);
  };

  const closePlatformDialog = () => {
    setPlatformDialogOpen(false);
    setEditingPlatform(null);
    setPlatformForm({ name: "", label: "", icon: "", og_image: "" });
  };

  const openMoodDialog = (mood?: Mood) => {
    if (mood) {
      setEditingMood(mood);
      setMoodForm({ 
        name: mood.name, 
        label: mood.label, 
        emoji: mood.emoji || "✨",
        description: mood.description || "" 
      });
    } else {
      setEditingMood(null);
      setMoodForm({ name: "", label: "", emoji: "✨", description: "" });
    }
    setMoodDialogOpen(true);
  };

  const closeMoodDialog = () => {
    setMoodDialogOpen(false);
    setEditingMood(null);
    setMoodForm({ name: "", label: "", emoji: "✨", description: "" });
  };

  const handlePlatformSubmit = () => {
    if (!platformForm.name || !platformForm.label) {
      toast.error("নাম ও লেবেল আবশ্যক");
      return;
    }
    if (editingPlatform) {
      updatePlatformMutation.mutate({
        id: editingPlatform.id,
        previousName: editingPlatform.name,
        ...platformForm,
      });
    } else {
      createPlatformMutation.mutate(platformForm);
    }
  };

  const handleMoodSubmit = () => {
    if (!moodForm.name || !moodForm.label) {
      toast.error("নাম ও লেবেল আবশ্যক");
      return;
    }
    if (!selectedPlatformId && !editingMood) {
      toast.error("প্রথমে একটি প্ল্যাটফর্ম সিলেক্ট করুন");
      return;
    }
    if (editingMood) {
      updateMoodMutation.mutate({
        id: editingMood.id,
        previousName: editingMood.name,
        platform_id: editingMood.platform_id,
        ...moodForm,
      });
    } else {
      createMoodMutation.mutate({ ...moodForm, platform_id: selectedPlatformId! });
    }
  };

  const selectedPlatform = platforms?.find(p => p.id === selectedPlatformId);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Layers className="h-5 w-5" />
          প্ল্যাটফর্ম ও মুড/টাইপ ম্যানেজার
        </CardTitle>
        <CardDescription>
          প্ল্যাটফর্ম অনুযায়ী মুড/টাইপ যোগ, এডিট ও ডিলিট করুন
        </CardDescription>
      </CardHeader>
      <CardContent className="p-4 sm:p-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-4 w-full sm:w-auto grid grid-cols-3 sm:flex">
            <TabsTrigger value="platforms" className="text-xs sm:text-sm">প্ল্যাটফর্ম ({platforms?.length || 0})</TabsTrigger>
            <TabsTrigger value="moods" className="text-xs sm:text-sm">মুড/টাইপ</TabsTrigger>
            <TabsTrigger value="content" className="text-xs sm:text-sm">
              <FileText className="w-3 h-3 mr-1" />
              কন্টেন্ট
            </TabsTrigger>
          </TabsList>

          {/* Platforms Tab */}
          <TabsContent value="platforms">
            <div className="flex justify-end mb-4">
              <Button onClick={() => openPlatformDialog()} size="sm" className="w-full sm:w-auto">
                <Plus className="h-4 w-4 mr-2" />
                নতুন প্ল্যাটফর্ম
              </Button>
            </div>
            
            {platformsLoading ? (
              <p className="text-center py-8 text-muted-foreground">লোড হচ্ছে...</p>
            ) : (
              <div className="space-y-2">
                {platforms?.map((platform, index) => (
                  <div
                    key={platform.id}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-lg border gap-3 ${
                      !platform.is_active ? "opacity-50 bg-muted" : "bg-card"
                    }`}
                  >
                    <div className="flex items-center gap-2 sm:gap-3">
                      {/* Reorder buttons */}
                      <div className="flex flex-col gap-0.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-5 w-5 sm:h-6 sm:w-6"
                          disabled={index === 0}
                          onClick={() => reorderPlatformMutation.mutate({ id: platform.id, direction: "up" })}
                        >
                          <ChevronUp className="h-3 w-3 sm:h-4 sm:w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-5 w-5 sm:h-6 sm:w-6"
                          disabled={index === platforms.length - 1}
                          onClick={() => reorderPlatformMutation.mutate({ id: platform.id, direction: "down" })}
                        >
                          <ChevronDown className="h-3 w-3 sm:h-4 sm:w-4" />
                        </Button>
                      </div>
                      {platform.icon && (
                        <img 
                          src={platform.icon} 
                          alt={platform.name} 
                          className="w-6 h-6 sm:w-8 sm:h-8 object-contain rounded"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-sm sm:text-base truncate">{platform.label}</p>
                        <p className="text-xs sm:text-sm text-muted-foreground truncate">{platform.name}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 sm:gap-2 justify-end flex-wrap">
                      <Badge variant={platform.is_active ? "default" : "secondary"} className="text-xs">
                        {platform.is_active ? "সক্রিয়" : "নিষ্ক্রিয়"}
                      </Badge>
                      <Switch
                        checked={platform.is_active}
                        onCheckedChange={(checked) =>
                          togglePlatformMutation.mutate({ id: platform.id, is_active: checked })
                        }
                      />
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openPlatformDialog(platform)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => {
                          if (confirm("এই প্ল্যাটফর্ম এবং এর সমস্ত মুড মুছে যাবে। আপনি কি নিশ্চিত?")) {
                            deletePlatformMutation.mutate(platform.id);
                          }
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Moods Tab */}
          <TabsContent value="moods">
            <div className="flex flex-col sm:flex-row justify-between gap-4 mb-4">
              <Select value={selectedPlatformId || ""} onValueChange={setSelectedPlatformId}>
                <SelectTrigger className="w-full sm:w-64">
                  <SelectValue placeholder="প্ল্যাটফর্ম সিলেক্ট করুন" />
                </SelectTrigger>
                <SelectContent>
                  {platforms?.map((platform) => (
                    <SelectItem key={platform.id} value={platform.id}>
                      {platform.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Button onClick={() => openMoodDialog()} disabled={!selectedPlatformId}>
                <Plus className="h-4 w-4 mr-2" />
                নতুন মুড/টাইপ
              </Button>
            </div>

            {!selectedPlatformId ? (
              <p className="text-center py-8 text-muted-foreground">
                মুড/টাইপ দেখতে একটি প্ল্যাটফর্ম সিলেক্ট করুন
              </p>
            ) : moodsLoading ? (
              <p className="text-center py-8 text-muted-foreground">লোড হচ্ছে...</p>
            ) : moods?.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground">
                এই প্ল্যাটফর্মে কোনো মুড/টাইপ নেই। নতুন যোগ করুন।
              </p>
            ) : (
              <div className="space-y-2">
                {moods?.map((mood, index) => (
                  <div
                    key={mood.id}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-lg border gap-3 ${
                      !mood.is_active ? "opacity-50 bg-muted" : "bg-card"
                    }`}
                  >
                    <div className="flex items-center gap-2 sm:gap-3">
                      {/* Reorder buttons */}
                      <div className="flex flex-col gap-0.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-5 w-5 sm:h-6 sm:w-6"
                          disabled={index === 0}
                          onClick={() => reorderMoodMutation.mutate({ id: mood.id, direction: "up" })}
                        >
                          <ChevronUp className="h-3 w-3 sm:h-4 sm:w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-5 w-5 sm:h-6 sm:w-6"
                          disabled={index === moods.length - 1}
                          onClick={() => reorderMoodMutation.mutate({ id: mood.id, direction: "down" })}
                        >
                          <ChevronDown className="h-3 w-3 sm:h-4 sm:w-4" />
                        </Button>
                      </div>
                      <span className="text-lg sm:text-xl">{mood.emoji || "✨"}</span>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-sm sm:text-base truncate">{mood.label}</p>
                        <p className="text-xs sm:text-sm text-muted-foreground truncate">{mood.name}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 sm:gap-2 justify-end flex-wrap">
                      <Badge variant={mood.is_active ? "default" : "secondary"} className="text-xs">
                        {mood.is_active ? "সক্রিয়" : "নিষ্ক্রিয়"}
                      </Badge>
                      <Switch
                        checked={mood.is_active}
                        onCheckedChange={(checked) =>
                          toggleMoodMutation.mutate({ id: mood.id, is_active: checked })
                        }
                      />
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openMoodDialog(mood)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => {
                          if (confirm("আপনি কি এই মুড/টাইপ মুছে ফেলতে চান?")) {
                            deleteMoodMutation.mutate(mood.id);
                          }
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Content Editor Tab */}
          <TabsContent value="content">
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row justify-between gap-4 mb-4">
                <Select 
                  value={contentPlatformId || ""} 
                  onValueChange={(val) => {
                    setContentPlatformId(val);
                    const platform = platforms?.find(p => p.id === val);
                    setContentEditorValue(platform?.custom_content || "");
                    setShowContentPreview(false);
                  }}
                >
                  <SelectTrigger className="w-full sm:w-64">
                    <SelectValue placeholder="প্ল্যাটফর্ম সিলেক্ট করুন" />
                  </SelectTrigger>
                  <SelectContent>
                    {platforms?.map((platform) => (
                      <SelectItem key={platform.id} value={platform.id}>
                        {platform.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {contentPlatformId && (
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowContentPreview(!showContentPreview)}
                    >
                      <Eye className="w-4 h-4 mr-2" />
                      {showContentPreview ? "এডিট করুন" : "প্রিভিউ"}
                    </Button>
                    <Button
                      size="sm"
                      onClick={async () => {
                        if (!contentPlatformId) return;
                        setIsContentSaving(true);
                        try {
                          const { error } = await supabase
                            .from("platforms")
                            .update({ custom_content: contentEditorValue || null })
                            .eq("id", contentPlatformId);
                          
                          if (error) throw error;
                          
                          queryClient.invalidateQueries({ queryKey: ["admin-platforms"] });
                          queryClient.invalidateQueries({ queryKey: ["platforms"] });
                          queryClient.invalidateQueries({ queryKey: ["platform"] });
                          toast.success("কন্টেন্ট সেভ হয়েছে!");
                        } catch (error: any) {
                          toast.error("সেভ করতে সমস্যা: " + error.message);
                        } finally {
                          setIsContentSaving(false);
                        }
                      }}
                      disabled={isContentSaving}
                    >
                      {isContentSaving ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          সেভ হচ্ছে...
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4 mr-2" />
                          সেভ করুন
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </div>

              {!contentPlatformId ? (
                <div className="text-center py-12 bg-muted/30 rounded-lg border border-dashed">
                  <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">
                    কন্টেন্ট এডিট করতে একটি প্ল্যাটফর্ম সিলেক্ট করুন
                  </p>
                  <p className="text-sm text-muted-foreground mt-2">
                    প্রতিটি প্ল্যাটফর্মের জন্য আলাদা নির্দেশিকা ও বিস্তারিত তথ্য যোগ করতে পারবেন
                  </p>
                </div>
              ) : showContentPreview ? (
                <div className="border rounded-lg p-6 bg-card min-h-[300px]">
                  <h4 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Eye className="w-5 h-5" />
                    প্রিভিউ - {platforms?.find(p => p.id === contentPlatformId)?.label}
                  </h4>
                  {contentEditorValue ? (
                    <div 
                      className="prose prose-sm dark:prose-invert max-w-none"
                      dangerouslySetInnerHTML={{ 
                        __html: DOMPurify.sanitize(contentEditorValue, {
                          ADD_TAGS: ['iframe'],
                          ADD_ATTR: ['allow', 'allowfullscreen', 'frameborder', 'scrolling']
                        }) 
                      }} 
                    />
                  ) : (
                    <p className="text-muted-foreground italic">কোনো কন্টেন্ট নেই</p>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                    <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">
                      ℹ️ এখানে কী লিখবেন?
                    </h4>
                    <ul className="text-sm text-blue-800 dark:text-blue-200 list-disc list-inside space-y-1">
                      <li>এই টুল কীভাবে ব্যবহার করতে হবে</li>
                      <li>প্ল্যাটফর্ম সম্পর্কে বিস্তারিত তথ্য</li>
                      <li>কিছু টিপস এবং ট্রিকস</li>
                      <li>FAQ বা সাধারণ প্রশ্নোত্তর</li>
                    </ul>
                    <p className="text-xs text-blue-700 dark:text-blue-300 mt-2">
                      💡 HTML কোড ব্যবহার করে কন্টেন্টকে সুন্দরভাবে সাজাতে পারবেন
                    </p>
                  </div>

                  <Suspense fallback={
                    <div className="border rounded-lg p-8 bg-muted/20 flex items-center justify-center">
                      <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                      <span className="ml-2 text-muted-foreground">এডিটর লোড হচ্ছে...</span>
                    </div>
                  }>
                    <AdvancedEditor
                      content={contentEditorValue}
                      onChange={setContentEditorValue}
                      placeholder="এখানে প্ল্যাটফর্মের জন্য নির্দেশিকা ও বিস্তারিত তথ্য লিখুন..."
                    />
                  </Suspense>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>

        {/* Platform Dialog */}
        <Dialog open={platformDialogOpen} onOpenChange={setPlatformDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingPlatform ? "প্ল্যাটফর্ম এডিট করুন" : "নতুন প্ল্যাটফর্ম যোগ করুন"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div>
                <Label>নাম (ইংরেজি) *</Label>
                <Input
                  value={platformForm.name}
                  onChange={(e) => setPlatformForm({ ...platformForm, name: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
                  placeholder="facebook"
                />
              </div>
              <div>
                <Label>লেবেল (বাংলা) *</Label>
                <Input
                  value={platformForm.label}
                  onChange={(e) => setPlatformForm({ ...platformForm, label: e.target.value })}
                  placeholder="ফেসবুক"
                />
              </div>
              <div className="space-y-2">
                <Label>আইকন (URL বা ফাইল আপলোড)</Label>
                <div className="flex gap-2">
                  <Input
                    value={platformForm.icon}
                    onChange={(e) => setPlatformForm({ ...platformForm, icon: e.target.value })}
                    placeholder="https://example.com/icon.png"
                    className="flex-1"
                  />
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        
                        // Convert to base64 data URL
                        const reader = new FileReader();
                        reader.onload = (event) => {
                          const dataUrl = event.target?.result as string;
                          setPlatformForm({ ...platformForm, icon: dataUrl });
                          toast.success("আইকন আপলোড হয়েছে!");
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                    <Button type="button" variant="outline" asChild>
                      <span>
                        <Upload className="h-4 w-4 mr-1" />
                        আপলোড
                      </span>
                    </Button>
                  </label>
                </div>
                {platformForm.icon && (
                  <div className="flex items-center gap-2 p-2 border rounded-lg bg-muted/50">
                    <img 
                      src={platformForm.icon} 
                      alt="Preview" 
                      className="w-10 h-10 object-contain rounded"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                    <span className="text-sm text-muted-foreground truncate flex-1">আইকন প্রিভিউ</span>
                    <Button 
                      type="button" 
                      variant="ghost" 
                      size="sm"
                      onClick={() => setPlatformForm({ ...platformForm, icon: "" })}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>

              {/* OG Image Field */}
              <div>
                <Label>OG Image (সোশ্যাল শেয়ার ব্যাকগ্রাউন্ড)</Label>
                <p className="text-xs text-muted-foreground mb-2">
                  সোশ্যাল মিডিয়াতে শেয়ার করার সময় এই ইমেজ ব্যাকগ্রাউন্ড হিসেবে দেখাবে
                </p>
                <div className="flex gap-2">
                  <Input
                    value={platformForm.og_image}
                    onChange={(e) => setPlatformForm({ ...platformForm, og_image: e.target.value })}
                    placeholder="https://example.com/og-background.jpg"
                  />
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        
                        try {
                          // Upload to Supabase Storage
                          const fileName = `og-${Date.now()}-${file.name}`;
                          const { data, error } = await supabase.storage
                            .from('blog-images')
                            .upload(`og-images/${fileName}`, file);
                          
                          if (error) throw error;
                          
                          const { data: urlData } = supabase.storage
                            .from('blog-images')
                            .getPublicUrl(`og-images/${fileName}`);
                          
                          setPlatformForm({ ...platformForm, og_image: urlData.publicUrl });
                          toast.success("OG Image আপলোড হয়েছে!");
                        } catch (err: any) {
                          toast.error("আপলোড ব্যর্থ: " + err.message);
                        }
                      }}
                    />
                    <Button type="button" variant="outline" asChild>
                      <span>
                        <Upload className="h-4 w-4 mr-1" />
                        আপলোড
                      </span>
                    </Button>
                  </label>
                </div>
                {platformForm.og_image && (
                  <div className="mt-2 flex items-center gap-2 p-2 border rounded-lg bg-muted/50">
                    <img 
                      src={platformForm.og_image} 
                      alt="OG Preview" 
                      className="w-24 h-14 object-cover rounded"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                    <span className="text-sm text-muted-foreground truncate flex-1">OG Image প্রিভিউ</span>
                    <Button 
                      type="button" 
                      variant="ghost" 
                      size="sm"
                      onClick={() => setPlatformForm({ ...platformForm, og_image: "" })}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>

              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={closePlatformDialog}>বাতিল</Button>
                <Button onClick={handlePlatformSubmit}>
                  {editingPlatform ? "আপডেট" : "যোগ করুন"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Mood Dialog */}
        <Dialog open={moodDialogOpen} onOpenChange={setMoodDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingMood ? "মুড/টাইপ এডিট করুন" : `${selectedPlatform?.label || ""} - নতুন মুড/টাইপ যোগ করুন`}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div>
                <Label>নাম (ইংরেজি) *</Label>
                <Input
                  value={moodForm.name}
                  onChange={(e) => setMoodForm({ ...moodForm, name: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
                  placeholder="motivation"
                />
              </div>
              <div>
                <Label>লেবেল (বাংলা) *</Label>
                <Input
                  value={moodForm.label}
                  onChange={(e) => setMoodForm({ ...moodForm, label: e.target.value })}
                  placeholder="মোটিভেশনাল"
                />
              </div>
              <div>
                <Label>ইমোজি</Label>
                <Input
                  value={moodForm.emoji}
                  onChange={(e) => setMoodForm({ ...moodForm, emoji: e.target.value })}
                  placeholder="💪"
                />
              </div>
              <div>
                <Label>বিবরণ (ঐচ্ছিক)</Label>
                <Input
                  value={moodForm.description}
                  onChange={(e) => setMoodForm({ ...moodForm, description: e.target.value })}
                  placeholder="সংক্ষিপ্ত বিবরণ..."
                />
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={closeMoodDialog}>বাতিল</Button>
                <Button onClick={handleMoodSubmit}>
                  {editingMood ? "আপডেট" : "যোগ করুন"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}

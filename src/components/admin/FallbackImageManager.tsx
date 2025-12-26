import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { usePlatforms, useMoodsByPlatformId, useMoods } from "@/hooks/usePlatformsAndMoods";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Image, Plus, Trash2, Upload, Eye, Palette } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

interface ImageTemplate {
  id: string;
  platform: string;
  mood: string;
  background_image_url: string;
  text_color: string;
  text_shadow: string;
  font_family: string;
  font_size: string;
  text_position: string;
  overlay_color: string;
  is_active: boolean;
  created_at: string;
}

const textPositions = [
  { value: "center", label: "মাঝখানে" },
  { value: "top", label: "উপরে" },
  { value: "bottom", label: "নিচে" },
  { value: "left", label: "বামে" },
  { value: "right", label: "ডানে" },
];

const fontFamilies = [
  { value: "Arial, sans-serif", label: "Arial" },
  { value: "'Noto Sans Bengali', sans-serif", label: "Noto Sans Bengali" },
  { value: "'Hind Siliguri', sans-serif", label: "Hind Siliguri" },
  { value: "Georgia, serif", label: "Georgia" },
  { value: "'Courier New', monospace", label: "Courier New" },
];

export function FallbackImageManager() {
  const queryClient = useQueryClient();
  const { data: platforms = [], isLoading: platformsLoading } = usePlatforms();
  const { data: allMoods = [] } = useMoods();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState<ImageTemplate | null>(null);
  const [selectedPlatformId, setSelectedPlatformId] = useState("");
  
  // Fetch moods for selected platform
  const { data: platformMoods = [], isLoading: moodsLoading } = useMoodsByPlatformId(selectedPlatformId || null);
  
  const [newTemplate, setNewTemplate] = useState({
    platform: "",
    mood: "",
    background_image_url: "",
    text_color: "#FFFFFF",
    text_shadow: "2px 2px 4px rgba(0,0,0,0.5)",
    font_family: "Arial, sans-serif",
    font_size: "24px",
    text_position: "center",
    overlay_color: "rgba(0,0,0,0.3)",
  });

  const { data: templates, isLoading } = useQuery({
    queryKey: ["fallback-image-templates"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("fallback_image_templates")
        .select("*")
        .order("platform", { ascending: true });
      
      if (error) throw error;
      return data as ImageTemplate[];
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const fileExt = file.name.split(".").pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `fallback-templates/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("blog-images")
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("blog-images")
        .getPublicUrl(filePath);

      return publicUrl;
    },
    onSuccess: (url) => {
      setNewTemplate(prev => ({ ...prev, background_image_url: url }));
      toast.success("ইমেজ আপলোড হয়েছে!");
    },
    onError: (error) => {
      toast.error("ইমেজ আপলোড ব্যর্থ: " + error.message);
    },
  });

  const createMutation = useMutation({
    mutationFn: async (template: typeof newTemplate) => {
      const { data, error } = await supabase
        .from("fallback_image_templates")
        .insert([template])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fallback-image-templates"] });
      toast.success("টেমপ্লেট যোগ হয়েছে!");
      setIsDialogOpen(false);
      resetForm();
    },
    onError: (error) => {
      toast.error("টেমপ্লেট যোগ করতে ব্যর্থ: " + error.message);
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from("fallback_image_templates")
        .update({ is_active })
        .eq("id", id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fallback-image-templates"] });
      toast.success("স্ট্যাটাস আপডেট হয়েছে!");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("fallback_image_templates")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fallback-image-templates"] });
      toast.success("টেমপ্লেট মুছে ফেলা হয়েছে!");
    },
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("শুধুমাত্র ইমেজ ফাইল আপলোড করুন");
      return;
    }

    setUploading(true);
    try {
      await uploadMutation.mutateAsync(file);
    } finally {
      setUploading(false);
    }
  };

  const resetForm = () => {
    setNewTemplate({
      platform: "",
      mood: "",
      background_image_url: "",
      text_color: "#FFFFFF",
      text_shadow: "2px 2px 4px rgba(0,0,0,0.5)",
      font_family: "Arial, sans-serif",
      font_size: "24px",
      text_position: "center",
      overlay_color: "rgba(0,0,0,0.3)",
    });
  };

  const handleSubmit = () => {
    console.log("Submitting template:", newTemplate);
    if (!newTemplate.platform) {
      toast.error("প্ল্যাটফর্ম সিলেক্ট করুন");
      return;
    }
    if (!newTemplate.mood) {
      toast.error("মুড/টাইপ সিলেক্ট করুন");
      return;
    }
    if (!newTemplate.background_image_url) {
      toast.error("ব্যাকগ্রাউন্ড ইমেজ আপলোড করুন");
      return;
    }
    createMutation.mutate(newTemplate);
  };

  const getPlatformLabel = (value: string) => 
    platforms.find(p => p.name === value)?.label || value;
  
  const getMoodLabel = (value: string) => 
    allMoods.find(m => m.name === value)?.label || value;

  if (isLoading) {
    return <div className="text-center py-8">লোড হচ্ছে...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Image className="h-5 w-5" />
              ফলব্যাক ইমেজ টেমপ্লেট
            </CardTitle>
            <CardDescription>
              AI বন্ধ থাকলে এই ব্যাকগ্রাউন্ড ইমেজগুলো ব্যবহার হবে
            </CardDescription>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                নতুন টেমপ্লেট
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>নতুন ইমেজ টেমপ্লেট যোগ করুন</DialogTitle>
                <DialogDescription>
                  প্ল্যাটফর্ম ও মুড অনুযায়ী ব্যাকগ্রাউন্ড ইমেজ আপলোড করুন
                </DialogDescription>
              </DialogHeader>
              
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>প্ল্যাটফর্ম *</Label>
                    <Select
                      value={selectedPlatformId}
                      onValueChange={(value) => {
                        setSelectedPlatformId(value);
                        const platform = platforms.find(p => p.id === value);
                        setNewTemplate(prev => ({ ...prev, platform: platform?.name || "", mood: "" }));
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="প্ল্যাটফর্ম বাছুন" />
                      </SelectTrigger>
                      <SelectContent>
                        {platforms.map(p => (
                          <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>মুড/টাইপ *</Label>
                    <Select
                      value={newTemplate.mood}
                      onValueChange={(value) => setNewTemplate(prev => ({ ...prev, mood: value }))}
                      disabled={!selectedPlatformId || moodsLoading}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder={moodsLoading ? "লোড হচ্ছে..." : "মুড বাছুন"} />
                      </SelectTrigger>
                      <SelectContent>
                        {platformMoods.map(m => (
                          <SelectItem key={m.id} value={m.name}>{m.emoji} {m.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>ব্যাকগ্রাউন্ড ইমেজ *</Label>
                  <div className="flex gap-2">
                    <Input
                      value={newTemplate.background_image_url}
                      onChange={(e) => setNewTemplate(prev => ({ ...prev, background_image_url: e.target.value }))}
                      placeholder="ইমেজ URL অথবা আপলোড করুন"
                    />
                    <Label className="cursor-pointer">
                      <Button variant="outline" disabled={uploading} asChild>
                        <span>
                          <Upload className="h-4 w-4 mr-2" />
                          {uploading ? "আপলোড..." : "আপলোড"}
                        </span>
                      </Button>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleFileUpload}
                        disabled={uploading}
                      />
                    </Label>
                  </div>
                  {newTemplate.background_image_url && (
                    <img 
                      src={newTemplate.background_image_url} 
                      alt="Preview" 
                      className="mt-2 max-h-32 rounded-lg object-cover"
                    />
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Palette className="h-4 w-4" />
                      টেক্সট কালার
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        type="color"
                        value={newTemplate.text_color}
                        onChange={(e) => setNewTemplate(prev => ({ ...prev, text_color: e.target.value }))}
                        className="w-12 h-10 p-1"
                      />
                      <Input
                        value={newTemplate.text_color}
                        onChange={(e) => setNewTemplate(prev => ({ ...prev, text_color: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>ফন্ট সাইজ</Label>
                    <Input
                      value={newTemplate.font_size}
                      onChange={(e) => setNewTemplate(prev => ({ ...prev, font_size: e.target.value }))}
                      placeholder="24px"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>ফন্ট ফ্যামিলি</Label>
                    <Select
                      value={newTemplate.font_family}
                      onValueChange={(value) => setNewTemplate(prev => ({ ...prev, font_family: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {fontFamilies.map(f => (
                          <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>টেক্সট পজিশন</Label>
                    <Select
                      value={newTemplate.text_position}
                      onValueChange={(value) => setNewTemplate(prev => ({ ...prev, text_position: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {textPositions.map(p => (
                          <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>টেক্সট শ্যাডো</Label>
                  <Input
                    value={newTemplate.text_shadow}
                    onChange={(e) => setNewTemplate(prev => ({ ...prev, text_shadow: e.target.value }))}
                    placeholder="2px 2px 4px rgba(0,0,0,0.5)"
                  />
                </div>

                <div className="space-y-2">
                  <Label>ওভারলে কালার</Label>
                  <Input
                    value={newTemplate.overlay_color}
                    onChange={(e) => setNewTemplate(prev => ({ ...prev, overlay_color: e.target.value }))}
                    placeholder="rgba(0,0,0,0.3)"
                  />
                </div>

                <Button 
                  onClick={handleSubmit} 
                  disabled={createMutation.isPending}
                  className="w-full"
                >
                  {createMutation.isPending ? "সেভ হচ্ছে..." : "সেভ করুন"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {!templates || templates.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Image className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>কোনো টেমপ্লেট নেই। নতুন টেমপ্লেট যোগ করুন।</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {templates.map((template) => (
              <Card key={template.id} className={`overflow-hidden ${!template.is_active ? 'opacity-50' : ''}`}>
                <div className="relative h-32">
                  <img
                    src={template.background_image_url}
                    alt={`${template.platform} - ${template.mood}`}
                    className="w-full h-full object-cover"
                  />
                  <div 
                    className="absolute inset-0 flex items-center justify-center"
                    style={{ backgroundColor: template.overlay_color }}
                  >
                    <span
                      style={{
                        color: template.text_color,
                        fontFamily: template.font_family,
                        fontSize: template.font_size,
                        textShadow: template.text_shadow,
                      }}
                    >
                      Sample Text
                    </span>
                  </div>
                </div>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <span className="font-medium">{getPlatformLabel(template.platform)}</span>
                      <span className="text-muted-foreground mx-2">•</span>
                      <span className="text-muted-foreground">{getMoodLabel(template.mood)}</span>
                    </div>
                    <Switch
                      checked={template.is_active}
                      onCheckedChange={(checked) => toggleMutation.mutate({ id: template.id, is_active: checked })}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPreviewTemplate(template)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        if (confirm("এই টেমপ্লেট মুছে ফেলতে চান?")) {
                          deleteMutation.mutate(template.id);
                        }
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Preview Dialog */}
        <Dialog open={!!previewTemplate} onOpenChange={() => setPreviewTemplate(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>টেমপ্লেট প্রিভিউ</DialogTitle>
            </DialogHeader>
            {previewTemplate && (
              <div className="relative aspect-video rounded-lg overflow-hidden">
                <img
                  src={previewTemplate.background_image_url}
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
                <div 
                  className="absolute inset-0 flex items-center justify-center p-4"
                  style={{ backgroundColor: previewTemplate.overlay_color }}
                >
                  <p
                    className="text-center max-w-[80%]"
                    style={{
                      color: previewTemplate.text_color,
                      fontFamily: previewTemplate.font_family,
                      fontSize: previewTemplate.font_size,
                      textShadow: previewTemplate.text_shadow,
                    }}
                  >
                    এটি একটি স্যাম্পল বায়ো টেক্সট যা ইমেজে দেখানো হবে।
                  </p>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}

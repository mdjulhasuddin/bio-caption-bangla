import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Type, Plus, Trash2, Upload, Eye } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

interface CustomFont {
  id: string;
  name: string;
  font_file_url: string;
  is_active: boolean;
  created_at: string;
}

export function FontManager() {
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [previewFont, setPreviewFont] = useState<CustomFont | null>(null);
  const [previewText, setPreviewText] = useState("বাংলা টাইপোগ্রাফি ফন্ট প্রিভিউ");

  const [newFont, setNewFont] = useState({
    name: "",
    font_file_url: ""
  });

  const { data: fonts, isLoading } = useQuery({
    queryKey: ["custom-fonts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("custom_fonts")
        .select("*")
        .order("name", { ascending: true });
      if (error) throw error;
      return data as CustomFont[];
    }
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const fileExt = file.name.split(".").pop()?.toLowerCase();
      if (fileExt !== "ttf" && fileExt !== "otf" && fileExt !== "woff" && fileExt !== "woff2") {
        throw new Error("শুধুমাত্র TTF, OTF, WOFF, WOFF2 ফন্ট ফাইল সাপোর্ট করে");
      }

      // Basic client-side guardrails (storage policies should still enforce this server-side)
      const MAX_FONT_BYTES = 2 * 1024 * 1024; // 2MB
      if (file.size > MAX_FONT_BYTES) {
        throw new Error("ফন্ট ফাইলটি বড় হয়ে গেছে (২MB-এর কম হতে হবে)");
      }

      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError } = await supabase.storage.from("fonts").upload(filePath, file, {
        contentType: `font/${fileExt === "ttf" ? "truetype" : fileExt === "otf" ? "opentype" : fileExt}`,
      });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("fonts")
        .getPublicUrl(filePath);

      return { url: publicUrl, name: file.name.replace(`.${fileExt}`, "") };
    },
    onSuccess: (data) => {
      setNewFont(prev => ({
        ...prev,
        font_file_url: data.url,
        name: prev.name || data.name
      }));
      toast.success("ফন্ট আপলোড হয়েছে!");
    },
    onError: (error) => {
      toast.error("ফন্ট আপলোড ব্যর্থ: " + error.message);
    }
  });

  const createMutation = useMutation({
    mutationFn: async (font: typeof newFont) => {
      const { data, error } = await supabase
        .from("custom_fonts")
        .insert([font])
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["custom-fonts"] });
      toast.success("ফন্ট যোগ হয়েছে!");
      setIsDialogOpen(false);
      resetForm();
    },
    onError: (error) => {
      toast.error("ফন্ট যোগ করতে ব্যর্থ: " + error.message);
    }
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from("custom_fonts")
        .update({ is_active })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["custom-fonts"] });
      toast.success("স্ট্যাটাস আপডেট হয়েছে!");
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("custom_fonts")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["custom-fonts"] });
      toast.success("ফন্ট মুছে ফেলা হয়েছে!");
    }
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      await uploadMutation.mutateAsync(file);
    } finally {
      setUploading(false);
    }
  };

  const resetForm = () => {
    setNewFont({
      name: "",
      font_file_url: ""
    });
  };

  const handleSubmit = () => {
    if (!newFont.name) {
      toast.error("ফন্টের নাম দিন");
      return;
    }
    if (!newFont.font_file_url) {
      toast.error("ফন্ট ফাইল আপলোড করুন");
      return;
    }
    createMutation.mutate(newFont);
  };

  if (isLoading) {
    return <div className="text-center py-8">লোড হচ্ছে...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Type className="h-5 w-5" />
              বাংলা ফন্ট ম্যানেজার
            </CardTitle>
            <CardDescription>
              ইমেজ তৈরির সময় র‍্যান্ডমলি এই ফন্টগুলো ব্যবহার হবে
            </CardDescription>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                নতুন ফন্ট
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>নতুন বাংলা ফন্ট যোগ করুন</DialogTitle>
                <DialogDescription>
                  TTF ফরম্যাটে বাংলা ফন্ট আপলোড করুন
                </DialogDescription>
              </DialogHeader>
              
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label>ফন্টের নাম *</Label>
                  <Input 
                    value={newFont.name} 
                    onChange={(e) => setNewFont(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="যেমন: সোলায়মানলিপি"
                  />
                </div>

                <div className="space-y-2">
                  <Label>ফন্ট ফাইল (.ttf) *</Label>
                  <div className="flex gap-2">
                    <Input 
                      value={newFont.font_file_url} 
                      onChange={(e) => setNewFont(prev => ({ ...prev, font_file_url: e.target.value }))}
                      placeholder="ফন্ট URL অথবা আপলোড করুন"
                      readOnly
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
                        accept=".ttf,.otf,.woff,.woff2"
                        className="hidden" 
                        onChange={handleFileUpload}
                        disabled={uploading}
                      />
                    </Label>
                  </div>
                </div>

                {newFont.font_file_url && (
                  <div className="p-4 bg-muted rounded-lg">
                    <p className="text-sm text-muted-foreground mb-2">প্রিভিউ:</p>
                    <style>{`
                      @font-face {
                        font-family: 'PreviewFont';
                        src: url('${newFont.font_file_url}');
                      }
                    `}</style>
                    <p style={{ fontFamily: 'PreviewFont', fontSize: '24px' }}>
                      বাংলা টাইপোগ্রাফি ফন্ট টেস্ট
                    </p>
                  </div>
                )}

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
        {!fonts || fonts.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Type className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>কোনো ফন্ট নেই। নতুন ফন্ট যোগ করুন।</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {fonts.map((font) => (
              <Card key={font.id} className={`overflow-hidden ${!font.is_active ? 'opacity-50' : ''}`}>
                <CardContent className="p-4">
                  <style>{`
                    @font-face {
                      font-family: 'Font-${font.id}';
                      src: url('${font.font_file_url}');
                    }
                  `}</style>
                  
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-medium">{font.name}</h3>
                    <Switch
                      checked={font.is_active}
                      onCheckedChange={(checked) => toggleMutation.mutate({ id: font.id, is_active: checked })}
                    />
                  </div>
                  
                  <div 
                    className="p-3 bg-muted rounded-lg mb-3"
                    style={{ fontFamily: `Font-${font.id}`, fontSize: '18px' }}
                  >
                    বাংলা টাইপোগ্রাফি
                  </div>
                  
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => setPreviewFont(font)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="destructive" 
                      size="sm"
                      onClick={() => {
                        if (confirm("এই ফন্ট মুছে ফেলতে চান?")) {
                          deleteMutation.mutate(font.id);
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
        <Dialog open={!!previewFont} onOpenChange={() => setPreviewFont(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>ফন্ট প্রিভিউ: {previewFont?.name}</DialogTitle>
            </DialogHeader>
            {previewFont && (
              <div className="space-y-4">
                <style>{`
                  @font-face {
                    font-family: 'PreviewFont-${previewFont.id}';
                    src: url('${previewFont.font_file_url}');
                  }
                `}</style>
                
                <div className="space-y-2">
                  <Label>প্রিভিউ টেক্সট</Label>
                  <Input 
                    value={previewText}
                    onChange={(e) => setPreviewText(e.target.value)}
                    placeholder="টেক্সট লিখুন..."
                  />
                </div>
                
                <div className="p-6 bg-muted rounded-lg">
                  <p 
                    style={{ fontFamily: `PreviewFont-${previewFont.id}`, fontSize: '28px', lineHeight: '1.5' }}
                  >
                    {previewText}
                  </p>
                </div>
                
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[16, 20, 24, 28, 32, 40].map((size) => (
                    <div key={size} className="p-2 bg-muted/50 rounded">
                      <p 
                        style={{ fontFamily: `PreviewFont-${previewFont.id}`, fontSize: `${size}px` }}
                      >
                        বাংলা
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">{size}px</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { ImageIcon, Loader2, Save, Sparkles, Palette, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface Settings {
  isEnabled: boolean;
  dailyLimit: string;
  model: string;
  quality: string;
  style: string;
}

const ImageGenerationSettings = () => {
  const [settings, setSettings] = useState<Settings>({
    isEnabled: false,
    dailyLimit: "10",
    model: "google/gemini-2.5-flash-image-preview",
    quality: "standard",
    style: "modern",
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data } = await supabase
        .from("app_settings")
        .select("key, value")
        .in("key", [
          "image_generation_enabled",
          "daily_image_limit",
          "image_model",
          "image_quality",
          "image_style",
        ]);

      if (data) {
        const settingsMap: Record<string, any> = {};
        data.forEach((item) => {
          settingsMap[item.key] = item.value;
        });

        setSettings({
          isEnabled: settingsMap.image_generation_enabled === "true" || settingsMap.image_generation_enabled === true,
          dailyLimit: String(settingsMap.daily_image_limit || "10"),
          model: String(settingsMap.image_model || "google/gemini-2.5-flash-image-preview").replace(/"/g, ""),
          quality: String(settingsMap.image_quality || "standard").replace(/"/g, ""),
          style: String(settingsMap.image_style || "modern").replace(/"/g, ""),
        });
      }
    } catch (error) {
      console.error("Error fetching settings:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const updates = [
        { key: "image_generation_enabled", value: settings.isEnabled ? "true" : "false" },
        { key: "daily_image_limit", value: settings.dailyLimit },
        { key: "image_model", value: settings.model },
        { key: "image_quality", value: settings.quality },
        { key: "image_style", value: settings.style },
      ];

      for (const update of updates) {
        const { error } = await supabase
          .from("app_settings")
          .update({ value: update.value })
          .eq("key", update.key);

        if (error) throw error;
      }

      toast({
        title: "সেটিংস সেভ হয়েছে",
        description: "ইমেজ জেনারেশন সেটিংস আপডেট করা হয়েছে",
      });
    } catch (error) {
      console.error("Error saving settings:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "সেটিংস সেভ করতে সমস্যা হয়েছে",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ImageIcon className="w-5 h-5" />
          ইমেজ জেনারেশন সেটিংস
        </CardTitle>
        <CardDescription>
          ইউজারদের বায়ো থেকে ইমেজ তৈরির অপশন কন্ট্রোল করুন
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Enable/Disable Toggle */}
        <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
          <div className="space-y-0.5">
            <Label htmlFor="image-gen-toggle" className="font-medium">ইমেজ জেনারেশন চালু/বন্ধ</Label>
            <p className="text-sm text-muted-foreground">
              এটি বন্ধ করলে ইউজাররা বায়ো থেকে ইমেজ তৈরি করতে পারবে না
            </p>
          </div>
          <Switch
            id="image-gen-toggle"
            checked={settings.isEnabled}
            onCheckedChange={(checked) => setSettings({ ...settings, isEnabled: checked })}
          />
        </div>

        {/* AI Model Selection */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <Label>AI মডেল সিলেক্ট করুন</Label>
          </div>
          <Select
            value={settings.model}
            onValueChange={(value) => setSettings({ ...settings, model: value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="মডেল সিলেক্ট করুন" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="google/gemini-2.5-flash-image-preview">
                <div className="flex items-center gap-2">
                  <span>Gemini Flash</span>
                  <Badge variant="secondary" className="text-xs">দ্রুত</Badge>
                </div>
              </SelectItem>
              <SelectItem value="google/gemini-3-pro-image-preview">
                <div className="flex items-center gap-2">
                  <span>Gemini 3 Pro</span>
                  <Badge variant="default" className="text-xs">প্রিমিয়াম</Badge>
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
          <p className="text-sm text-muted-foreground">
            Gemini 3 Pro আরো প্রফেশনাল ও উন্নত মানের ইমেজ তৈরি করে
          </p>
        </div>

        {/* Image Quality */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-primary" />
            <Label>ইমেজ কোয়ালিটি</Label>
          </div>
          <Select
            value={settings.quality}
            onValueChange={(value) => setSettings({ ...settings, quality: value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="কোয়ালিটি সিলেক্ট করুন" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="standard">স্ট্যান্ডার্ড (দ্রুত)</SelectItem>
              <SelectItem value="high">হাই কোয়ালিটি (বিস্তারিত)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Image Style */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-primary" />
            <Label>ডিফল্ট ইমেজ স্টাইল</Label>
          </div>
          <Select
            value={settings.style}
            onValueChange={(value) => setSettings({ ...settings, style: value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="স্টাইল সিলেক্ট করুন" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="modern">মডার্ন</SelectItem>
              <SelectItem value="minimal">মিনিমাল</SelectItem>
              <SelectItem value="vibrant">ভাইব্রেন্ট</SelectItem>
              <SelectItem value="elegant">এলিগ্যান্ট</SelectItem>
              <SelectItem value="professional">প্রফেশনাল</SelectItem>
              <SelectItem value="creative">ক্রিয়েটিভ</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Daily Limit */}
        <div className="space-y-2">
          <Label htmlFor="daily-limit">দৈনিক ইমেজ লিমিট (প্রতি ইউজার)</Label>
          <Input
            id="daily-limit"
            type="number"
            min="1"
            max="100"
            value={settings.dailyLimit}
            onChange={(e) => setSettings({ ...settings, dailyLimit: e.target.value })}
            className="max-w-[200px]"
          />
          <p className="text-sm text-muted-foreground">
            প্রতিদিন একজন ইউজার কতটি ইমেজ তৈরি করতে পারবে
          </p>
        </div>

        {/* Current Config Summary */}
        <div className="p-4 rounded-lg border bg-card">
          <h4 className="font-medium mb-2">বর্তমান কনফিগারেশন</h4>
          <div className="flex flex-wrap gap-2">
            <Badge variant={settings.isEnabled ? "default" : "secondary"}>
              {settings.isEnabled ? "চালু" : "বন্ধ"}
            </Badge>
            <Badge variant="outline">
              {settings.model.includes("3-pro") ? "Gemini 3 Pro" : "Gemini Flash"}
            </Badge>
            <Badge variant="outline">
              {settings.quality === "high" ? "হাই কোয়ালিটি" : "স্ট্যান্ডার্ড"}
            </Badge>
            <Badge variant="outline">
              {settings.style}
            </Badge>
            <Badge variant="outline">
              দৈনিক {settings.dailyLimit}টি
            </Badge>
          </div>
        </div>

        <Button onClick={handleSave} disabled={isSaving} className="w-full sm:w-auto">
          {isSaving ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              সেভ হচ্ছে...
            </>
          ) : (
            <>
              <Save className="w-4 h-4 mr-2" />
              সেটিংস সেভ করুন
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
};

export default ImageGenerationSettings;

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Trash2, Save, Link as LinkIcon, Smartphone, ChevronUp, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";

interface QuickLink {
  id: string;
  to: string;
  label: string;
  icon: string;
}

interface FooterPlatform {
  id: string;
  label: string;
  href: string;
  icon: string;
  gradient: string;
}

const defaultQuickLinks: QuickLink[] = [
  { id: "1", to: "/", label: "হোম", icon: "🏠" },
  { id: "2", to: "/blog", label: "ব্লগ", icon: "📝" },
  { id: "3", to: "/about", label: "আমাদের সম্পর্কে", icon: "ℹ️" },
  { id: "4", to: "/contact", label: "যোগাযোগ", icon: "💬" },
  { id: "5", to: "/privacy-policy", label: "গোপনীয়তা নীতি", icon: "🔒" },
  { id: "6", to: "/disclaimer", label: "দাবিত্যাগ", icon: "⚠️" },
];

const defaultPlatforms: FooterPlatform[] = [
  { id: "1", label: "Facebook", href: "#", icon: "facebook", gradient: "from-blue-500 to-blue-600" },
  { id: "2", label: "Instagram", href: "#", icon: "instagram", gradient: "from-pink-500 to-purple-500" },
  { id: "3", label: "Twitter", href: "#", icon: "twitter", gradient: "from-sky-400 to-sky-500" },
  { id: "4", label: "YouTube", href: "#", icon: "youtube", gradient: "from-red-500 to-red-600" },
];

const emojiOptions = ["🏠", "📝", "ℹ️", "💬", "🔒", "⚠️", "📧", "📞", "📍", "⭐", "💡", "🎯", "🔗", "📌", "✨", "🎨", "🛠️", "📊"];

const iconOptions = [
  { value: "facebook", label: "Facebook" },
  { value: "instagram", label: "Instagram" },
  { value: "twitter", label: "Twitter" },
  { value: "youtube", label: "YouTube" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "tiktok", label: "TikTok" },
  { value: "pinterest", label: "Pinterest" },
  { value: "whatsapp", label: "WhatsApp" },
];

const gradientOptions = [
  { value: "from-blue-500 to-blue-600", label: "Blue" },
  { value: "from-pink-500 to-purple-500", label: "Pink-Purple" },
  { value: "from-sky-400 to-sky-500", label: "Sky" },
  { value: "from-red-500 to-red-600", label: "Red" },
  { value: "from-green-500 to-green-600", label: "Green" },
  { value: "from-orange-500 to-orange-600", label: "Orange" },
  { value: "from-purple-500 to-purple-600", label: "Purple" },
  { value: "from-teal-500 to-teal-600", label: "Teal" },
];

const FooterSettings = () => {
  const [quickLinks, setQuickLinks] = useState<QuickLink[]>(defaultQuickLinks);
  const [platforms, setPlatforms] = useState<FooterPlatform[]>(defaultPlatforms);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('site_settings')
        .select('*')
        .in('setting_key', ['footer_quick_links', 'footer_platforms']);

      if (error) throw error;

      data?.forEach(setting => {
        if (setting.setting_key === 'footer_quick_links' && setting.setting_value) {
          try {
            const parsed = JSON.parse(setting.setting_value);
            if (Array.isArray(parsed) && parsed.length > 0) {
              setQuickLinks(parsed);
            }
          } catch (e) {
            console.error('Error parsing quick links:', e);
          }
        }
        if (setting.setting_key === 'footer_platforms' && setting.setting_value) {
          try {
            const parsed = JSON.parse(setting.setting_value);
            if (Array.isArray(parsed) && parsed.length > 0) {
              setPlatforms(parsed);
            }
          } catch (e) {
            console.error('Error parsing platforms:', e);
          }
        }
      });
    } catch (error) {
      console.error('Error fetching footer settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const saveSetting = async (key: string, value: string) => {
    const { data: existing } = await supabase
      .from('site_settings')
      .select('id')
      .eq('setting_key', key)
      .single();

    if (existing) {
      await supabase
        .from('site_settings')
        .update({ setting_value: value, updated_at: new Date().toISOString() })
        .eq('setting_key', key);
    } else {
      await supabase
        .from('site_settings')
        .insert({
          setting_key: key,
          setting_value: value,
          label: key === 'footer_quick_links' ? 'Footer Quick Links' : 'Footer Platforms',
          setting_group: 'footer',
          setting_type: 'json'
        });
    }
  };

  const handleSaveQuickLinks = async () => {
    setIsSaving(true);
    try {
      await saveSetting('footer_quick_links', JSON.stringify(quickLinks));
      queryClient.invalidateQueries({ queryKey: ['site-settings'] });
      toast.success("কুইক লিংক সেভ করা হয়েছে!");
    } catch (error) {
      toast.error("সেভ করতে সমস্যা হয়েছে");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSavePlatforms = async () => {
    setIsSaving(true);
    try {
      await saveSetting('footer_platforms', JSON.stringify(platforms));
      queryClient.invalidateQueries({ queryKey: ['site-settings'] });
      toast.success("প্ল্যাটফর্ম সেভ করা হয়েছে!");
    } catch (error) {
      toast.error("সেভ করতে সমস্যা হয়েছে");
    } finally {
      setIsSaving(false);
    }
  };

  const addQuickLink = () => {
    const newLink: QuickLink = {
      id: Date.now().toString(),
      to: "/",
      label: "নতুন লিংক",
      icon: "🔗"
    };
    setQuickLinks([...quickLinks, newLink]);
  };

  const updateQuickLink = (id: string, field: keyof QuickLink, value: string) => {
    setQuickLinks(quickLinks.map(link => 
      link.id === id ? { ...link, [field]: value } : link
    ));
  };

  const removeQuickLink = (id: string) => {
    setQuickLinks(quickLinks.filter(link => link.id !== id));
  };

  const moveQuickLink = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= quickLinks.length) return;
    
    const newLinks = [...quickLinks];
    [newLinks[index], newLinks[newIndex]] = [newLinks[newIndex], newLinks[index]];
    setQuickLinks(newLinks);
  };

  const movePlatform = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= platforms.length) return;
    
    const newPlatforms = [...platforms];
    [newPlatforms[index], newPlatforms[newIndex]] = [newPlatforms[newIndex], newPlatforms[index]];
    setPlatforms(newPlatforms);
  };

  const addPlatform = () => {
    const newPlatform: FooterPlatform = {
      id: Date.now().toString(),
      label: "নতুন প্ল্যাটফর্ম",
      href: "#",
      icon: "facebook",
      gradient: "from-blue-500 to-blue-600"
    };
    setPlatforms([...platforms, newPlatform]);
  };

  const updatePlatform = (id: string, field: keyof FooterPlatform, value: string) => {
    setPlatforms(platforms.map(platform => 
      platform.id === id ? { ...platform, [field]: value } : platform
    ));
  };

  const removePlatform = (id: string) => {
    setPlatforms(platforms.filter(platform => platform.id !== id));
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto"></div>
          <p className="mt-4 text-muted-foreground">লোড হচ্ছে...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold font-bengali">ফুটার সেটিংস</h2>
        <p className="text-muted-foreground font-bengali">ফুটারের কুইক লিংক এবং প্ল্যাটফর্ম সেকশন কাস্টমাইজ করুন</p>
      </div>

      <Tabs defaultValue="quick-links" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="quick-links" className="font-bengali gap-2">
            <LinkIcon className="w-4 h-4" />
            কুইক লিংক
          </TabsTrigger>
          <TabsTrigger value="platforms" className="font-bengali gap-2">
            <Smartphone className="w-4 h-4" />
            প্ল্যাটফর্ম
          </TabsTrigger>
        </TabsList>

        <TabsContent value="quick-links">
          <Card>
            <CardHeader>
              <CardTitle className="font-bengali flex items-center gap-2">
                <LinkIcon className="w-5 h-5" />
                দ্রুত লিংক
              </CardTitle>
              <CardDescription className="font-bengali">
                ফুটারে দেখানো দ্রুত লিংকগুলো ম্যানেজ করুন
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {quickLinks.map((link, index) => (
                <div key={link.id} className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
                  <div className="flex flex-col gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => moveQuickLink(index, 'up')}
                      disabled={index === 0}
                    >
                      <ChevronUp className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => moveQuickLink(index, 'down')}
                      disabled={index === quickLinks.length - 1}
                    >
                      <ChevronDown className="w-4 h-4" />
                    </Button>
                  </div>
                  
                  <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-3">
                    <div>
                      <Label className="text-xs font-bengali">আইকন</Label>
                      <select
                        value={link.icon}
                        onChange={(e) => updateQuickLink(link.id, 'icon', e.target.value)}
                        className="w-full h-10 px-3 rounded-md border border-input bg-background text-lg"
                      >
                        {emojiOptions.map(emoji => (
                          <option key={emoji} value={emoji}>{emoji}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div>
                      <Label className="text-xs font-bengali">লেবেল</Label>
                      <Input
                        value={link.label}
                        onChange={(e) => updateQuickLink(link.id, 'label', e.target.value)}
                        placeholder="লিংক নাম"
                        className="font-bengali"
                      />
                    </div>
                    
                    <div className="md:col-span-2">
                      <Label className="text-xs font-bengali">URL পাথ</Label>
                      <Input
                        value={link.to}
                        onChange={(e) => updateQuickLink(link.id, 'to', e.target.value)}
                        placeholder="/page-url"
                      />
                    </div>
                  </div>
                  
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeQuickLink(link.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}

              <div className="flex justify-between pt-4">
                <Button variant="outline" onClick={addQuickLink} className="font-bengali gap-2">
                  <Plus className="w-4 h-4" />
                  নতুন লিংক যোগ করুন
                </Button>
                
                <Button onClick={handleSaveQuickLinks} disabled={isSaving} className="font-bengali gap-2">
                  <Save className="w-4 h-4" />
                  {isSaving ? "সেভ হচ্ছে..." : "সেভ করুন"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="platforms">
          <Card>
            <CardHeader>
              <CardTitle className="font-bengali flex items-center gap-2">
                <Smartphone className="w-5 h-5" />
                প্ল্যাটফর্ম সেকশন
              </CardTitle>
              <CardDescription className="font-bengali">
                ফুটারে দেখানো প্ল্যাটফর্মগুলো ম্যানেজ করুন
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {platforms.map((platform, index) => (
                <div key={platform.id} className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
                  <div className="flex flex-col gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => movePlatform(index, 'up')}
                      disabled={index === 0}
                    >
                      <ChevronUp className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => movePlatform(index, 'down')}
                      disabled={index === platforms.length - 1}
                    >
                      <ChevronDown className="w-4 h-4" />
                    </Button>
                  </div>
                  
                  <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-3">
                    <div>
                      <Label className="text-xs font-bengali">আইকন</Label>
                      <select
                        value={platform.icon}
                        onChange={(e) => updatePlatform(platform.id, 'icon', e.target.value)}
                        className="w-full h-10 px-3 rounded-md border border-input bg-background"
                      >
                        {iconOptions.map(option => (
                          <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div>
                      <Label className="text-xs font-bengali">লেবেল</Label>
                      <Input
                        value={platform.label}
                        onChange={(e) => updatePlatform(platform.id, 'label', e.target.value)}
                        placeholder="প্ল্যাটফর্ম নাম"
                      />
                    </div>
                    
                    <div>
                      <Label className="text-xs font-bengali">লিংক</Label>
                      <Input
                        value={platform.href}
                        onChange={(e) => updatePlatform(platform.id, 'href', e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    
                    <div>
                      <Label className="text-xs font-bengali">কালার</Label>
                      <select
                        value={platform.gradient}
                        onChange={(e) => updatePlatform(platform.id, 'gradient', e.target.value)}
                        className="w-full h-10 px-3 rounded-md border border-input bg-background"
                      >
                        {gradientOptions.map(option => (
                          <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removePlatform(platform.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}

              <div className="flex justify-between pt-4">
                <Button variant="outline" onClick={addPlatform} className="font-bengali gap-2">
                  <Plus className="w-4 h-4" />
                  নতুন প্ল্যাটফর্ম যোগ করুন
                </Button>
                
                <Button onClick={handleSavePlatforms} disabled={isSaving} className="font-bengali gap-2">
                  <Save className="w-4 h-4" />
                  {isSaving ? "সেভ হচ্ছে..." : "সেভ করুন"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default FooterSettings;

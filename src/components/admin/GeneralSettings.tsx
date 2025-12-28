import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { useSiteSettings, useUpdateSiteSetting, SiteSetting } from '@/hooks/useSiteSettings';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Settings, Palette, Layout, Globe, Upload, Save, Image, Mail, Phone, MapPin, Facebook, Twitter, Instagram, Youtube, Linkedin, Bell } from 'lucide-react';

const GeneralSettings = () => {
  const { data: settings, isLoading } = useSiteSettings();
  const updateSetting = useUpdateSiteSetting();
  const [localSettings, setLocalSettings] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState<string | null>(null);

  useEffect(() => {
    if (settings) {
      const map = settings.reduce((acc, s) => {
        acc[s.setting_key] = s.setting_value || '';
        return acc;
      }, {} as Record<string, string>);
      setLocalSettings(map);
    }
  }, [settings]);

  const handleChange = (key: string, value: string) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async (key: string) => {
    await updateSetting.mutateAsync({ key, value: localSettings[key] });
  };

  const handleImageUpload = async (key: string, file: File) => {
    setUploading(key);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${key}-${Date.now()}.${fileExt}`;
      const filePath = `site-assets/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('blog-images')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('blog-images')
        .getPublicUrl(filePath);

      await updateSetting.mutateAsync({ key, value: publicUrl });
      setLocalSettings(prev => ({ ...prev, [key]: publicUrl }));
      toast.success('ছবি আপলোড হয়েছে');
    } catch (error) {
      toast.error('ছবি আপলোড করতে সমস্যা হয়েছে');
      console.error(error);
    } finally {
      setUploading(null);
    }
  };

  const getSettingsByGroup = (group: string): SiteSetting[] => {
    return settings?.filter(s => s.setting_group === group).sort((a, b) => a.sort_order - b.sort_order) || [];
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Settings className="h-6 w-6 text-primary" />
        <div>
          <h2 className="text-2xl font-bold">জেনারেল সেটিংস</h2>
          <p className="text-muted-foreground">ওয়েবসাইটের মূল সেটিংস কাস্টমাইজ করুন</p>
        </div>
      </div>

      <Tabs defaultValue="general" className="w-full">
        <TabsList className="grid w-full grid-cols-6 mb-6">
          <TabsTrigger value="general" className="flex items-center gap-2">
            <Globe className="h-4 w-4" />
            <span className="hidden sm:inline">সাধারণ</span>
          </TabsTrigger>
          <TabsTrigger value="colors" className="flex items-center gap-2">
            <Palette className="h-4 w-4" />
            <span className="hidden sm:inline">রঙ</span>
          </TabsTrigger>
          <TabsTrigger value="header" className="flex items-center gap-2">
            <Layout className="h-4 w-4" />
            <span className="hidden sm:inline">হেডার</span>
          </TabsTrigger>
          <TabsTrigger value="footer" className="flex items-center gap-2">
            <Layout className="h-4 w-4" />
            <span className="hidden sm:inline">ফুটার</span>
          </TabsTrigger>
          <TabsTrigger value="social" className="flex items-center gap-2">
            <Globe className="h-4 w-4" />
            <span className="hidden sm:inline">সোশ্যাল</span>
          </TabsTrigger>
          <TabsTrigger value="integrations" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            <span className="hidden sm:inline">ইন্টিগ্রেশন</span>
          </TabsTrigger>
        </TabsList>

        {/* General Settings */}
        <TabsContent value="general">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5" />
                সাধারণ সেটিংস
              </CardTitle>
              <CardDescription>ওয়েবসাইটের নাম, লোগো ও অন্যান্য মূল তথ্য</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {getSettingsByGroup('general').map((setting) => (
                <div key={setting.setting_key} className="space-y-2">
                  <Label htmlFor={setting.setting_key}>{setting.label}</Label>
                  {setting.description && (
                    <p className="text-sm text-muted-foreground">{setting.description}</p>
                  )}
                  
                  {setting.setting_type === 'image' ? (
                    <div className="space-y-3">
                      {localSettings[setting.setting_key] && (
                        <div className="relative w-32 h-32 border rounded-lg overflow-hidden">
                          <img 
                            src={localSettings[setting.setting_key]} 
                            alt={setting.label}
                            className="w-full h-full object-contain"
                          />
                        </div>
                      )}
                      <div className="flex gap-2">
                        <Input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleImageUpload(setting.setting_key, file);
                          }}
                          disabled={uploading === setting.setting_key}
                          className="flex-1"
                        />
                        {uploading === setting.setting_key && (
                          <div className="flex items-center text-sm text-muted-foreground">
                            আপলোড হচ্ছে...
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <Input
                          placeholder="অথবা ছবির URL দিন"
                          value={localSettings[setting.setting_key] || ''}
                          onChange={(e) => handleChange(setting.setting_key, e.target.value)}
                        />
                        <Button 
                          onClick={() => handleSave(setting.setting_key)}
                          disabled={updateSetting.isPending}
                          size="sm"
                        >
                          <Save className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <Input
                        id={setting.setting_key}
                        value={localSettings[setting.setting_key] || ''}
                        onChange={(e) => handleChange(setting.setting_key, e.target.value)}
                        placeholder={setting.description || ''}
                      />
                      <Button 
                        onClick={() => handleSave(setting.setting_key)}
                        disabled={updateSetting.isPending}
                        size="sm"
                      >
                        <Save className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Color Settings */}
        <TabsContent value="colors">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5" />
                রঙ সেটিংস
              </CardTitle>
              <CardDescription>ওয়েবসাইটের থিম কালার কাস্টমাইজ করুন (HSL ফরম্যাট: hue saturation% lightness%)</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {getSettingsByGroup('colors').map((setting) => (
                <div key={setting.setting_key} className="space-y-2">
                  <Label htmlFor={setting.setting_key}>{setting.label}</Label>
                  {setting.description && (
                    <p className="text-sm text-muted-foreground">{setting.description}</p>
                  )}
                  <div className="flex gap-2 items-center">
                    <div 
                      className="w-10 h-10 rounded-lg border shadow-sm"
                      style={{ backgroundColor: `hsl(${localSettings[setting.setting_key] || '0 0% 50%'})` }}
                    />
                    <Input
                      id={setting.setting_key}
                      value={localSettings[setting.setting_key] || ''}
                      onChange={(e) => handleChange(setting.setting_key, e.target.value)}
                      placeholder="262 83% 58%"
                      className="flex-1"
                    />
                    <Button 
                      onClick={() => handleSave(setting.setting_key)}
                      disabled={updateSetting.isPending}
                      size="sm"
                    >
                      <Save className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
              
              <div className="p-4 bg-muted rounded-lg">
                <h4 className="font-medium mb-2">কালার গাইড</h4>
                <p className="text-sm text-muted-foreground mb-2">
                  HSL ফরম্যাটে রঙ দিন। উদাহরণ:
                </p>
                <ul className="text-sm space-y-1 text-muted-foreground">
                  <li>• বেগুনি: <code className="bg-background px-1 rounded">262 83% 58%</code></li>
                  <li>• নীল: <code className="bg-background px-1 rounded">217 91% 60%</code></li>
                  <li>• সবুজ: <code className="bg-background px-1 rounded">142 71% 45%</code></li>
                  <li>• কমলা: <code className="bg-background px-1 rounded">25 95% 53%</code></li>
                  <li>• লাল: <code className="bg-background px-1 rounded">0 84% 60%</code></li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Header Settings */}
        <TabsContent value="header">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Layout className="h-5 w-5" />
                হেডার সেটিংস
              </CardTitle>
              <CardDescription>ওয়েবসাইটের হেডার কাস্টমাইজ করুন</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {getSettingsByGroup('header').map((setting) => (
                <div key={setting.setting_key} className="flex items-center justify-between">
                  <div>
                    <Label htmlFor={setting.setting_key}>{setting.label}</Label>
                    {setting.description && (
                      <p className="text-sm text-muted-foreground">{setting.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={localSettings[setting.setting_key] === 'true'}
                      onCheckedChange={(checked) => {
                        handleChange(setting.setting_key, checked ? 'true' : 'false');
                        updateSetting.mutate({ key: setting.setting_key, value: checked ? 'true' : 'false' });
                      }}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Footer Settings */}
        <TabsContent value="footer">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Layout className="h-5 w-5" />
                ফুটার সেটিংস
              </CardTitle>
              <CardDescription>ওয়েবসাইটের ফুটার তথ্য কাস্টমাইজ করুন</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {getSettingsByGroup('footer').map((setting) => {
                const getIcon = (key: string) => {
                  if (key.includes('email')) return <Mail className="h-4 w-4" />;
                  if (key.includes('phone')) return <Phone className="h-4 w-4" />;
                  if (key.includes('address')) return <MapPin className="h-4 w-4" />;
                  return null;
                };
                
                return (
                  <div key={setting.setting_key} className="space-y-2">
                    <Label htmlFor={setting.setting_key} className="flex items-center gap-2">
                      {getIcon(setting.setting_key)}
                      {setting.label}
                    </Label>
                    {setting.description && (
                      <p className="text-sm text-muted-foreground">{setting.description}</p>
                    )}
                    <div className="flex gap-2">
                      <Input
                        id={setting.setting_key}
                        value={localSettings[setting.setting_key] || ''}
                        onChange={(e) => handleChange(setting.setting_key, e.target.value)}
                        placeholder={setting.description || ''}
                      />
                      <Button 
                        onClick={() => handleSave(setting.setting_key)}
                        disabled={updateSetting.isPending}
                        size="sm"
                      >
                        <Save className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Social Settings */}
        <TabsContent value="social">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5" />
                সোশ্যাল মিডিয়া লিংক
              </CardTitle>
              <CardDescription>আপনার সোশ্যাল মিডিয়া প্রোফাইল লিংক যোগ করুন</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {getSettingsByGroup('social').map((setting) => {
                const getIcon = (key: string) => {
                  if (key.includes('facebook')) return <Facebook className="h-4 w-4" />;
                  if (key.includes('twitter')) return <Twitter className="h-4 w-4" />;
                  if (key.includes('instagram')) return <Instagram className="h-4 w-4" />;
                  if (key.includes('youtube')) return <Youtube className="h-4 w-4" />;
                  if (key.includes('linkedin')) return <Linkedin className="h-4 w-4" />;
                  return <Globe className="h-4 w-4" />;
                };
                
                return (
                  <div key={setting.setting_key} className="space-y-2">
                    <Label htmlFor={setting.setting_key} className="flex items-center gap-2">
                      {getIcon(setting.setting_key)}
                      {setting.label}
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        id={setting.setting_key}
                        value={localSettings[setting.setting_key] || ''}
                        onChange={(e) => handleChange(setting.setting_key, e.target.value)}
                        placeholder={`https://${setting.setting_key.replace('social_', '')}.com/your-profile`}
                      />
                      <Button 
                        onClick={() => handleSave(setting.setting_key)}
                        disabled={updateSetting.isPending}
                        size="sm"
                      >
                        <Save className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Integrations Settings */}
        <TabsContent value="integrations">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                পুশ নোটিফিকেশন (PushAlert)
              </CardTitle>
              <CardDescription>
                PushAlert ব্যবহার করে ওয়েব পুশ নোটিফিকেশন পাঠান।{' '}
                <a href="https://pushalert.co" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  PushAlert.co
                </a> থেকে Website ID নিন।
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {getSettingsByGroup('integrations').map((setting) => {
                if (setting.setting_type === 'boolean') {
                  return (
                    <div key={setting.setting_key} className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <Label htmlFor={setting.setting_key}>{setting.label}</Label>
                        {setting.description && (
                          <p className="text-sm text-muted-foreground">{setting.description}</p>
                        )}
                      </div>
                      <Switch
                        checked={localSettings[setting.setting_key] === 'true'}
                        onCheckedChange={(checked) => {
                          handleChange(setting.setting_key, checked ? 'true' : 'false');
                          updateSetting.mutate({ key: setting.setting_key, value: checked ? 'true' : 'false' });
                        }}
                      />
                    </div>
                  );
                }
                
                return (
                  <div key={setting.setting_key} className="space-y-2">
                    <Label htmlFor={setting.setting_key}>{setting.label}</Label>
                    {setting.description && (
                      <p className="text-sm text-muted-foreground">{setting.description}</p>
                    )}
                    <div className="flex gap-2">
                      <Input
                        id={setting.setting_key}
                        value={localSettings[setting.setting_key] || ''}
                        onChange={(e) => handleChange(setting.setting_key, e.target.value)}
                        placeholder="আপনার PushAlert Website ID"
                      />
                      <Button 
                        onClick={() => handleSave(setting.setting_key)}
                        disabled={updateSetting.isPending}
                        size="sm"
                      >
                        <Save className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
              
              <div className="p-4 bg-muted rounded-lg space-y-3">
                <h4 className="font-medium flex items-center gap-2">
                  <Bell className="h-4 w-4" />
                  সেটআপ গাইড
                </h4>
                <ol className="text-sm text-muted-foreground space-y-2 list-decimal list-inside">
                  <li><a href="https://pushalert.co" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">PushAlert.co</a> এ গিয়ে ফ্রি অ্যাকাউন্ট তৈরি করুন</li>
                  <li>আপনার ওয়েবসাইট যোগ করুন এবং Website ID কপি করুন</li>
                  <li>উপরের ফিল্ডে Website ID পেস্ট করুন</li>
                  <li>"পুশ নোটিফিকেশন সক্রিয়" অন করুন</li>
                  <li>PushAlert Dashboard থেকে নোটিফিকেশন পাঠান</li>
                </ol>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default GeneralSettings;

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Bot, Eye, EyeOff, Save, Sparkles, Zap, Power, AlertTriangle, Database, HardDrive } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface AISettings {
  provider: "gemini" | "openai" | "openrouter";
  geminiApiKey: string;
  openaiApiKey: string;
  openrouterApiKey: string;
  geminiModel: string;
  openaiModel: string;
  openrouterModel: string;
  isEnabled: boolean;
  autoSaveEnabled: boolean;
}

const defaultSettings: AISettings = {
  provider: "openrouter",
  geminiApiKey: "",
  openaiApiKey: "",
  openrouterApiKey: "",
  geminiModel: "gemini-2.0-flash",
  openaiModel: "gpt-4o-mini",
  openrouterModel: "google/gemini-2.0-flash-exp:free",
  isEnabled: true,
  autoSaveEnabled: true,
};

const AIProviderSettings = () => {
  const { toast } = useToast();
  const [settings, setSettings] = useState<AISettings>(defaultSettings);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [showOpenAIKey, setShowOpenAIKey] = useState(false);
  const [showOpenRouterKey, setShowOpenRouterKey] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from("app_settings")
        .select("*")
        .eq("key", "ai_provider_settings")
        .maybeSingle();

      if (error) throw error;
      
      if (data?.value) {
        const savedSettings = data.value as unknown as AISettings;
        setSettings({
          ...defaultSettings,
          ...savedSettings,
        });
      }
    } catch (error) {
      console.error("Error fetching AI settings:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const { data: existing } = await supabase
        .from("app_settings")
        .select("id")
        .eq("key", "ai_provider_settings")
        .maybeSingle();

      const settingsJson = JSON.parse(JSON.stringify(settings));
      
      if (existing) {
        const { error } = await supabase
          .from("app_settings")
          .update({
            value: settingsJson,
            updated_at: new Date().toISOString(),
          })
          .eq("key", "ai_provider_settings");

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("app_settings")
          .insert([{
            key: "ai_provider_settings",
            value: settingsJson,
            description: "AI Provider configuration for bio generation",
          }]);

        if (error) throw error;
      }

      toast({
        title: "সফল!",
        description: "AI প্রোভাইডার সেটিংস সেভ হয়েছে",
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
      <Card className="bg-card border-border">
        <CardContent className="p-6 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg font-bengali">
          <Bot className="w-5 h-5 text-primary" />
          AI প্রোভাইডার সেটিংস
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          বায়ো ও ইমেজ তৈরির জন্য AI প্রোভাইডার কনফিগার করুন
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Master AI Toggle - Prominent Section */}
        <div className={`p-4 rounded-lg border-2 ${settings.isEnabled ? 'bg-green-500/10 border-green-500/30' : 'bg-destructive/10 border-destructive/30'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-full ${settings.isEnabled ? 'bg-green-500/20' : 'bg-destructive/20'}`}>
                <Power className={`w-5 h-5 ${settings.isEnabled ? 'text-green-500' : 'text-destructive'}`} />
              </div>
              <div className="space-y-0.5">
                <Label className="font-bengali text-base font-semibold">
                  AI মাস্টার সুইচ
                </Label>
                <p className="text-xs text-muted-foreground">
                  সব AI সার্ভিস (Lovable AI সহ) চালু/বন্ধ করুন
                </p>
              </div>
            </div>
            <Switch
              checked={settings.isEnabled}
              onCheckedChange={(checked) =>
                setSettings({ ...settings, isEnabled: checked })
              }
              className="scale-125"
            />
          </div>
          
          {!settings.isEnabled && (
            <Alert variant="destructive" className="mt-4 border-destructive/50 bg-destructive/5">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="font-bengali">
                <strong>AI বন্ধ আছে:</strong> সব AI জেনারেশন বন্ধ। ডাটাবেজ থেকে ফলব্যাক বায়ো ব্যবহার হবে। 
                <span className="flex items-center gap-1 mt-1 text-muted-foreground">
                  <Database className="w-3 h-3" /> ফলব্যাক বায়ো ম্যানেজার থেকে বায়ো যোগ করুন
                </span>
              </AlertDescription>
            </Alert>
          )}
          
          {settings.isEnabled && (
            <div className="mt-3 flex items-center gap-2 text-xs text-green-600 dark:text-green-400">
              <Sparkles className="w-3 h-3" />
              <span className="font-bengali">AI সার্ভিস সক্রিয় - Lovable AI, OpenRouter, Gemini, OpenAI ব্যবহৃত হবে</span>
            </div>
          )}
        </div>

        {/* Auto-Save Toggle */}
        {settings.isEnabled && (
          <div className={`p-4 rounded-lg border-2 ${settings.autoSaveEnabled ? 'bg-blue-500/10 border-blue-500/30' : 'bg-muted/30 border-border'}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-full ${settings.autoSaveEnabled ? 'bg-blue-500/20' : 'bg-muted'}`}>
                  <HardDrive className={`w-5 h-5 ${settings.autoSaveEnabled ? 'text-blue-500' : 'text-muted-foreground'}`} />
                </div>
                <div className="space-y-0.5">
                  <Label className="font-bengali text-base font-semibold">
                    অটো-সেভ ফলব্যাক
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    AI জেনারেটেড বায়ো অটোমেটিক্যালি ফলব্যাক ডাটাবেজে সেভ হবে
                  </p>
                </div>
              </div>
              <Switch
                checked={settings.autoSaveEnabled}
                onCheckedChange={(checked) =>
                  setSettings({ ...settings, autoSaveEnabled: checked })
                }
                className="scale-110"
              />
            </div>
            
            {settings.autoSaveEnabled && (
              <div className="mt-3 flex items-center gap-2 text-xs text-blue-600 dark:text-blue-400">
                <Database className="w-3 h-3" />
                <span className="font-bengali">ইউজাররা যত বায়ো তৈরি করবে সব ফলব্যাক বায়ো ম্যানেজারে সেভ হবে</span>
              </div>
            )}
            
            {!settings.autoSaveEnabled && (
              <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                <AlertTriangle className="w-3 h-3" />
                <span className="font-bengali">অটো-সেভ বন্ধ - AI জেনারেটেড বায়ো সেভ হবে না</span>
              </div>
            )}
          </div>
        )}

        {/* Provider Selection */}
        <div className="space-y-2">
          <Label className="font-bengali">সক্রিয় প্রোভাইডার</Label>
          <Select
            value={settings.provider}
            onValueChange={(value: "gemini" | "openai" | "openrouter") =>
              setSettings({ ...settings, provider: value })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="openrouter">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-purple-500" />
                  OpenRouter (সুপারিশকৃত)
                </div>
              </SelectItem>
              <SelectItem value="gemini">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-blue-500" />
                  Google Gemini
                </div>
              </SelectItem>
              <SelectItem value="openai">
                <div className="flex items-center gap-2">
                  <Bot className="w-4 h-4 text-green-500" />
                  OpenAI ChatGPT
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* OpenRouter Settings */}
        <div className="space-y-4 p-4 bg-purple-500/10 rounded-lg border border-purple-500/20">
          <h4 className="font-medium text-foreground flex items-center gap-2">
            <Zap className="w-4 h-4 text-purple-500" />
            OpenRouter সেটিংস (সুপারিশকৃত)
          </h4>
          <p className="text-xs text-muted-foreground">
            OpenRouter একাধিক AI মডেল সাপোর্ট করে এবং ফ্রি টায়ার আছে
          </p>
          
          <div className="space-y-2">
            <Label className="font-bengali">API Key</Label>
            <div className="relative">
              <Input
                type={showOpenRouterKey ? "text" : "password"}
                placeholder="sk-or-v1-..."
                value={settings.openrouterApiKey}
                onChange={(e) =>
                  setSettings({ ...settings, openrouterApiKey: e.target.value })
                }
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8"
                onClick={() => setShowOpenRouterKey(!showOpenRouterKey)}
              >
                {showOpenRouterKey ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              <a href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                openrouter.ai/keys
              </a> থেকে ফ্রি API key নিন
            </p>
          </div>

          <div className="space-y-2">
            <Label className="font-bengali">মডেল</Label>
            <Select
              value={settings.openrouterModel}
              onValueChange={(value) =>
                setSettings({ ...settings, openrouterModel: value })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="google/gemini-2.0-flash-exp:free">Gemini 2.0 Flash (ফ্রি)</SelectItem>
                <SelectItem value="google/gemini-flash-1.5-8b-exp">Gemini 1.5 Flash 8B (ফ্রি)</SelectItem>
                <SelectItem value="google/gemini-2.5-flash-preview:free">Gemini 2.5 Flash Preview (ফ্রি)</SelectItem>
                <SelectItem value="meta-llama/llama-3.2-3b-instruct:free">Llama 3.2 3B (ফ্রি)</SelectItem>
                <SelectItem value="mistralai/mistral-7b-instruct:free">Mistral 7B (ফ্রি)</SelectItem>
                <SelectItem value="openai/gpt-4o-mini">GPT-4o Mini (পেইড)</SelectItem>
                <SelectItem value="openai/gpt-4o">GPT-4o (পেইড)</SelectItem>
                <SelectItem value="anthropic/claude-3.5-sonnet">Claude 3.5 Sonnet (পেইড)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Gemini Settings */}
        <div className="space-y-4 p-4 bg-secondary/30 rounded-lg border border-border">
          <h4 className="font-medium text-foreground flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-500" />
            Google Gemini সেটিংস
          </h4>
          
          <div className="space-y-2">
            <Label className="font-bengali">API Key</Label>
            <div className="relative">
              <Input
                type={showGeminiKey ? "text" : "password"}
                placeholder="AIzaSy..."
                value={settings.geminiApiKey}
                onChange={(e) =>
                  setSettings({ ...settings, geminiApiKey: e.target.value })
                }
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8"
                onClick={() => setShowGeminiKey(!showGeminiKey)}
              >
                {showGeminiKey ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Google AI Studio থেকে API key নিন
            </p>
          </div>

          <div className="space-y-2">
            <Label className="font-bengali">মডেল</Label>
            <Select
              value={settings.geminiModel}
              onValueChange={(value) =>
                setSettings({ ...settings, geminiModel: value })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="gemini-2.0-flash">Gemini 2.0 Flash (দ্রুত)</SelectItem>
                <SelectItem value="gemini-2.0-flash-lite">Gemini 2.0 Flash Lite (সবচেয়ে দ্রুত)</SelectItem>
                <SelectItem value="gemini-1.5-pro">Gemini 1.5 Pro (উন্নত)</SelectItem>
                <SelectItem value="gemini-1.5-flash">Gemini 1.5 Flash</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* OpenAI Settings */}
        <div className="space-y-4 p-4 bg-secondary/30 rounded-lg border border-border">
          <h4 className="font-medium text-foreground flex items-center gap-2">
            <Bot className="w-4 h-4 text-green-500" />
            OpenAI ChatGPT সেটিংস
          </h4>
          
          <div className="space-y-2">
            <Label className="font-bengali">API Key</Label>
            <div className="relative">
              <Input
                type={showOpenAIKey ? "text" : "password"}
                placeholder="sk-..."
                value={settings.openaiApiKey}
                onChange={(e) =>
                  setSettings({ ...settings, openaiApiKey: e.target.value })
                }
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8"
                onClick={() => setShowOpenAIKey(!showOpenAIKey)}
              >
                {showOpenAIKey ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              OpenAI Platform থেকে API key নিন
            </p>
          </div>

          <div className="space-y-2">
            <Label className="font-bengali">মডেল</Label>
            <Select
              value={settings.openaiModel}
              onValueChange={(value) =>
                setSettings({ ...settings, openaiModel: value })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="gpt-4o">GPT-4o (সবচেয়ে উন্নত)</SelectItem>
                <SelectItem value="gpt-4o-mini">GPT-4o Mini (দ্রুত ও সাশ্রয়ী)</SelectItem>
                <SelectItem value="gpt-4-turbo">GPT-4 Turbo</SelectItem>
                <SelectItem value="gpt-3.5-turbo">GPT-3.5 Turbo (সাশ্রয়ী)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Current Config Summary */}
        <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
          <p className="text-sm text-foreground font-bengali">
            <span className="font-medium">বর্তমান কনফিগারেশন:</span>{" "}
            {settings.provider === "openrouter" ? (
              <>
                <Zap className="w-4 h-4 inline text-purple-500 mx-1" />
                OpenRouter ({settings.openrouterModel})
                {!settings.openrouterApiKey && (
                  <span className="text-destructive ml-2">⚠️ API key নেই</span>
                )}
              </>
            ) : settings.provider === "gemini" ? (
              <>
                <Sparkles className="w-4 h-4 inline text-blue-500 mx-1" />
                Google Gemini ({settings.geminiModel})
                {!settings.geminiApiKey && (
                  <span className="text-destructive ml-2">⚠️ API key নেই</span>
                )}
              </>
            ) : (
              <>
                <Bot className="w-4 h-4 inline text-green-500 mx-1" />
                OpenAI ({settings.openaiModel})
                {!settings.openaiApiKey && (
                  <span className="text-destructive ml-2">⚠️ API key নেই</span>
                )}
              </>
            )}
          </p>
        </div>

        {/* Save Button */}
        <Button
          onClick={handleSave}
          disabled={isSaving}
          className="w-full"
          variant="hero"
        >
          {isSaving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              সেভ হচ্ছে...
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              সেটিংস সেভ করুন
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
};

export default AIProviderSettings;

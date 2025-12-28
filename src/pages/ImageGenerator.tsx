import { useState, useRef } from "react";
import { Helmet } from "react-helmet-async";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { usePlatformsAndMoods } from "@/hooks/usePlatformsAndMoods";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  Image as ImageIcon,
  Sparkles,
  Download,
  Share2,
  Copy,
  Loader2,
  Wand2,
  Palette,
  Type,
  ArrowRight,
  LogIn,
  RefreshCw,
} from "lucide-react";

const ImageGenerator = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { platforms, moods, isLoading: platformsLoading } = usePlatformsAndMoods();

  const [bioText, setBioText] = useState("");
  const [platform, setPlatform] = useState("");
  const [mood, setMood] = useState("");
  const [generating, setGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [usedProvider, setUsedProvider] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Compose bio text on background image
  const composeBioImage = async (backgroundUrl: string, text: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        reject("Canvas not found");
        return;
      }

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject("Canvas context not found");
        return;
      }

      const img = new window.Image();
      img.crossOrigin = "anonymous";

      img.onload = () => {
        canvas.width = 1080;
        canvas.height = 1080;

        // Draw background
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        // Add semi-transparent overlay
        ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Configure text
        const maxWidth = canvas.width - 120;
        const lineHeight = 52;
        const startY = canvas.height / 2;

        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 38px 'Noto Serif Bengali', 'Hind Siliguri', Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        // Text shadow
        ctx.shadowColor = "rgba(0, 0, 0, 0.7)";
        ctx.shadowBlur = 8;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;

        // Word wrap
        const words = text.split(" ");
        const lines: string[] = [];
        let currentLine = "";

        for (const word of words) {
          const testLine = currentLine ? `${currentLine} ${word}` : word;
          const metrics = ctx.measureText(testLine);
          if (metrics.width > maxWidth && currentLine) {
            lines.push(currentLine);
            currentLine = word;
          } else {
            currentLine = testLine;
          }
        }
        if (currentLine) lines.push(currentLine);

        // Draw lines centered
        const totalHeight = lines.length * lineHeight;
        const textStartY = startY - totalHeight / 2 + lineHeight / 2;

        lines.forEach((line, index) => {
          ctx.fillText(line, canvas.width / 2, textStartY + index * lineHeight);
        });

        // Reset shadow
        ctx.shadowColor = "transparent";
        ctx.shadowBlur = 0;

        // Add watermark
        const watermarkImg = new window.Image();
        watermarkImg.src = "/images/watermark.png";
        watermarkImg.onload = () => {
          const wmWidth = 120;
          const wmHeight = 40;
          ctx.globalAlpha = 0.7;
          ctx.drawImage(
            watermarkImg,
            canvas.width - wmWidth - 20,
            canvas.height - wmHeight - 20,
            wmWidth,
            wmHeight
          );
          ctx.globalAlpha = 1;
          resolve(canvas.toDataURL("image/png"));
        };
        watermarkImg.onerror = () => {
          resolve(canvas.toDataURL("image/png"));
        };
      };

      img.onerror = () => {
        reject("Failed to load image");
      };

      img.src = backgroundUrl;
    });
  };

  const handleGenerate = async () => {
    if (!bioText.trim()) {
      toast.error("অনুগ্রহ করে বায়ো/ক্যাপশন লিখুন");
      return;
    }

    if (!user) {
      toast.error("ইমেজ তৈরি করতে লগইন করুন");
      navigate("/auth");
      return;
    }

    setGenerating(true);
    setGeneratedImage(null);

    try {
      const { data, error } = await supabase.functions.invoke("generate-bio-image", {
        body: {
          bioText: bioText.trim(),
          platform: platform && platform !== "any" ? platform : undefined,
          mood: mood && mood !== "any" ? mood : undefined,
        },
      });

      if (error) throw error;

      if (data?.imageUrl) {
        // Check if we need to compose text on background
        if (data.usedFallback || data.provider === "fallback") {
          const composedImage = await composeBioImage(data.imageUrl, bioText.trim());
          setGeneratedImage(composedImage);
        } else {
          setGeneratedImage(data.imageUrl);
        }
        setUsedProvider(data.provider || "ai");
        toast.success("ইমেজ তৈরি হয়েছে!");
      } else {
        throw new Error(data?.error || "ইমেজ তৈরি করতে সমস্যা হয়েছে");
      }
    } catch (err: any) {
      console.error("Image generation error:", err);
      toast.error(err.message || "ইমেজ তৈরি করতে সমস্যা হয়েছে");
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!generatedImage) return;

    const link = document.createElement("a");
    link.href = generatedImage;
    link.download = `bio-image-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("ইমেজ ডাউনলোড হয়েছে!");
  };

  const handleCopy = async () => {
    if (!generatedImage) return;

    try {
      const response = await fetch(generatedImage);
      const blob = await response.blob();
      await navigator.clipboard.write([
        new ClipboardItem({ [blob.type]: blob }),
      ]);
      toast.success("ইমেজ কপি হয়েছে!");
    } catch {
      toast.error("ইমেজ কপি করা যায়নি");
    }
  };

  const handleShare = async () => {
    if (!generatedImage) return;

    try {
      const response = await fetch(generatedImage);
      const blob = await response.blob();
      const file = new File([blob], "bio-image.png", { type: "image/png" });

      if (navigator.share && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: "Bio Caption Image",
        });
      } else {
        handleCopy();
      }
    } catch {
      handleCopy();
    }
  };

  const filteredMoods = platform && platform !== "any"
    ? moods.filter((m) => m.platform_id === platform || !m.platform_id)
    : moods;

  return (
    <>
      <Helmet>
        <title>ইমেজ জেনারেটর - বায়ো ও ক্যাপশন দিয়ে সুন্দর ইমেজ তৈরি করুন</title>
        <meta
          name="description"
          content="আপনার বায়ো, ক্যাপশন বা স্ট্যাটাস দিয়ে সুন্দর ও প্রফেশনাল ইমেজ তৈরি করুন। AI দিয়ে অটোমেটিক ব্যাকগ্রাউন্ড জেনারেট হবে।"
        />
      </Helmet>

      <Navbar />

      {/* Hidden canvas for composing images */}
      <canvas ref={canvasRef} style={{ display: "none" }} />

      <main className="min-h-screen pt-20 pb-12 bg-gradient-to-br from-background via-secondary/20 to-background">
        {/* Hero Section */}
        <section className="container mx-auto px-4 py-8 md:py-12">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
              <Wand2 className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-primary">AI পাওয়ারড ইমেজ জেনারেটর</span>
            </div>
            <h1 className="text-3xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-primary via-accent to-primary bg-[length:200%_auto] bg-clip-text text-transparent animate-shimmer">
              বায়ো দিয়ে সুন্দর ইমেজ তৈরি করুন
            </h1>
            <p className="text-lg text-muted-foreground">
              আপনার বায়ো, ক্যাপশন বা স্ট্যাটাস লিখুন - AI স্বয়ংক্রিয়ভাবে সুন্দর ব্যাকগ্রাউন্ড সহ ইমেজ তৈরি করে দেবে
            </p>
          </div>

          {/* Main Content */}
          <div className="grid lg:grid-cols-2 gap-8 max-w-6xl mx-auto">
            {/* Left: Input Form */}
            <Card className="border-2 border-primary/10 shadow-xl bg-card/80 backdrop-blur">
              <CardContent className="p-6 md:p-8 space-y-6">
                {/* Bio Text Input */}
                <div className="space-y-3">
                  <Label className="text-base font-semibold flex items-center gap-2">
                    <Type className="w-4 h-4 text-primary" />
                    আপনার বায়ো / ক্যাপশন / স্ট্যাটাস
                  </Label>
                  <Textarea
                    value={bioText}
                    onChange={(e) => setBioText(e.target.value)}
                    placeholder="এখানে আপনার বায়ো, ক্যাপশন বা স্ট্যাটাস লিখুন..."
                    className="min-h-[150px] text-lg resize-none border-2 focus:border-primary transition-colors"
                    maxLength={500}
                  />
                  <p className="text-xs text-muted-foreground text-right">
                    {bioText.length}/500
                  </p>
                </div>

                {/* Platform & Mood Selection */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Palette className="w-4 h-4 text-primary" />
                      প্ল্যাটফর্ম (ঐচ্ছিক)
                    </Label>
                    <Select value={platform} onValueChange={setPlatform}>
                      <SelectTrigger>
                        <SelectValue placeholder="প্ল্যাটফর্ম বেছে নিন" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="any">যেকোনো</SelectItem>
                        {platforms.map((p) => (
                          <SelectItem key={p.id} value={p.name}>
                            {p.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-primary" />
                      মুড (ঐচ্ছিক)
                    </Label>
                    <Select value={mood} onValueChange={setMood}>
                      <SelectTrigger>
                        <SelectValue placeholder="মুড বেছে নিন" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="any">যেকোনো</SelectItem>
                        {filteredMoods.map((m) => (
                          <SelectItem key={m.id} value={m.name}>
                            {m.emoji} {m.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Generate Button */}
                {authLoading ? (
                  <Button disabled className="w-full h-14 text-lg">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    লোড হচ্ছে...
                  </Button>
                ) : user ? (
                  <Button
                    onClick={handleGenerate}
                    disabled={generating || !bioText.trim()}
                    className="w-full h-14 text-lg bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity"
                  >
                    {generating ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        ইমেজ তৈরি হচ্ছে...
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-5 h-5" />
                        ইমেজ তৈরি করুন
                        <ArrowRight className="w-5 h-5" />
                      </>
                    )}
                  </Button>
                ) : (
                  <Button
                    onClick={() => navigate("/auth")}
                    className="w-full h-14 text-lg"
                  >
                    <LogIn className="w-5 h-5" />
                    লগইন করে ইমেজ তৈরি করুন
                  </Button>
                )}

                {/* Tips */}
                <div className="p-4 rounded-xl bg-secondary/50 border border-border">
                  <h4 className="font-semibold mb-2 text-sm">💡 টিপস</h4>
                  <ul className="text-xs text-muted-foreground space-y-1">
                    <li>• সংক্ষিপ্ত ও অর্থবহ বায়ো লিখুন (২-৩ লাইন সেরা)</li>
                    <li>• প্ল্যাটফর্ম ও মুড সিলেক্ট করলে ইমেজ আরও প্রাসঙ্গিক হবে</li>
                    <li>• AI স্বয়ংক্রিয়ভাবে সেরা ব্যাকগ্রাউন্ড তৈরি করবে</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            {/* Right: Preview */}
            <Card className="border-2 border-primary/10 shadow-xl bg-card/80 backdrop-blur">
              <CardContent className="p-6 md:p-8 flex flex-col h-full">
                <Label className="text-base font-semibold flex items-center gap-2 mb-4">
                  <ImageIcon className="w-4 h-4 text-primary" />
                  প্রিভিউ
                </Label>

                {/* Image Preview Area */}
                <div className="flex-1 flex items-center justify-center min-h-[400px] rounded-xl border-2 border-dashed border-border bg-secondary/30 overflow-hidden">
                  {generating ? (
                    <div className="text-center p-8">
                      <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center animate-pulse">
                        <Wand2 className="w-8 h-8 text-primary animate-bounce" />
                      </div>
                      <p className="text-muted-foreground">AI ইমেজ তৈরি করছে...</p>
                      <p className="text-xs text-muted-foreground mt-1">এটি কয়েক সেকেন্ড সময় নিতে পারে</p>
                    </div>
                  ) : generatedImage ? (
                    <img
                      src={generatedImage}
                      alt="Generated Bio Image"
                      className="w-full h-full object-contain rounded-lg"
                    />
                  ) : (
                    <div className="text-center p-8">
                      <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-secondary flex items-center justify-center">
                        <ImageIcon className="w-8 h-8 text-muted-foreground" />
                      </div>
                      <p className="text-muted-foreground">
                        বায়ো লিখে "ইমেজ তৈরি করুন" বাটনে ক্লিক করুন
                      </p>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                {generatedImage && (
                  <div className="mt-4 space-y-3">
                    <div className="flex gap-3">
                      <Button onClick={handleDownload} className="flex-1" variant="default">
                        <Download className="w-4 h-4" />
                        ডাউনলোড
                      </Button>
                      <Button onClick={handleCopy} variant="outline" className="flex-1">
                        <Copy className="w-4 h-4" />
                        কপি
                      </Button>
                      <Button onClick={handleShare} variant="outline" className="flex-1">
                        <Share2 className="w-4 h-4" />
                        শেয়ার
                      </Button>
                    </div>
                    <Button
                      onClick={handleGenerate}
                      variant="secondary"
                      className="w-full"
                      disabled={generating}
                    >
                      <RefreshCw className="w-4 h-4" />
                      আবার তৈরি করুন
                    </Button>
                    {usedProvider && (
                      <p className="text-xs text-center text-muted-foreground">
                        প্রোভাইডার: {usedProvider}
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Features Section */}
        <section className="container mx-auto px-4 py-12">
          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            <div className="text-center p-6 rounded-xl bg-card border border-border">
              <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center">
                <Wand2 className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-bold mb-2">AI পাওয়ারড</h3>
              <p className="text-sm text-muted-foreground">
                আধুনিক AI টেকনোলজি ব্যবহার করে সুন্দর ইমেজ তৈরি করুন
              </p>
            </div>
            <div className="text-center p-6 rounded-xl bg-card border border-border">
              <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-accent/10 flex items-center justify-center">
                <Palette className="w-6 h-6 text-accent" />
              </div>
              <h3 className="font-bold mb-2">কাস্টমাইজেবল</h3>
              <p className="text-sm text-muted-foreground">
                প্ল্যাটফর্ম ও মুড অনুযায়ী ইমেজ কাস্টমাইজ করুন
              </p>
            </div>
            <div className="text-center p-6 rounded-xl bg-card border border-border">
              <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-green-500/10 flex items-center justify-center">
                <Download className="w-6 h-6 text-green-500" />
              </div>
              <h3 className="font-bold mb-2">ইনস্ট্যান্ট ডাউনলোড</h3>
              <p className="text-sm text-muted-foreground">
                তৈরি করা ইমেজ সাথে সাথে ডাউনলোড বা শেয়ার করুন
              </p>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
};

export default ImageGenerator;

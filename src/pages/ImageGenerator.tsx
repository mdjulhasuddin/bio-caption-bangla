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
import { useCustomFonts, getRandomFont, loadCustomFont } from "@/hooks/useCustomFonts";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ImageGeneratorLoader from "@/components/ImageGeneratorLoader";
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
  const { user, session, loading: authLoading } = useAuth();
  const { platforms, moods, isLoading: platformsLoading } = usePlatformsAndMoods();
  const { data: customFonts } = useCustomFonts();

  const [bioText, setBioText] = useState("");
  const [platform, setPlatform] = useState("");
  const [mood, setMood] = useState("");
  const [generating, setGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [usedProvider, setUsedProvider] = useState<string | null>(null);
  const [remainingImages, setRemainingImages] = useState<number | null>(null);

  // Default image customization values (functionality preserved without UI)
  const textPosition: "center" | "top" | "bottom" = "center";
  const selectedTheme: "dark" | "neon" | "pastel" | "minimal" | "gemini-ai" = "neon";
  const isGeminiTypography = false;

  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Theme configurations (same as PlatformBio)
  const themeConfigs = {
    dark: {
      overlay: "rgba(0, 0, 0, 0.45)",
      textColor: "rgba(255, 255, 255, 0.98)",
      strokeColor: "rgba(0, 0, 0, 0.4)",
      watermarkColor: "rgba(255, 255, 255, 0.7)",
    },
    neon: {
      overlay: "rgba(10, 0, 30, 0.55)",
      textColor: "rgba(0, 255, 200, 0.98)",
      strokeColor: "rgba(255, 0, 150, 0.6)",
      watermarkColor: "rgba(255, 100, 255, 0.8)",
    },
    pastel: {
      overlay: "rgba(255, 230, 240, 0.4)",
      textColor: "rgba(80, 60, 80, 0.95)",
      strokeColor: "rgba(255, 200, 220, 0.5)",
      watermarkColor: "rgba(100, 80, 100, 0.7)",
    },
    minimal: {
      overlay: "rgba(255, 255, 255, 0.75)",
      textColor: "rgba(30, 30, 30, 0.95)",
      strokeColor: "rgba(200, 200, 200, 0.3)",
      watermarkColor: "rgba(100, 100, 100, 0.6)",
    },
    "gemini-ai": {
      overlay: "transparent",
      textColor: "transparent",
      strokeColor: "transparent",
      watermarkColor: "transparent",
    },
  };

  // Compose bio image function (same as PlatformBio)
  const composeBioImage = async ({
    backgroundSrc,
    text,
  }: {
    backgroundSrc: string;
    text: string;
  }): Promise<string> => {
    const size = 1024;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;

    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context not available");

    const theme = themeConfigs[selectedTheme];

    // Select a random custom font if available
    const randomFont = getRandomFont(customFonts);
    let fontFamily = '"Kalpurush"';
    let customFontName = "";

    // Text block area
    const paddingX = 80;
    const paddingY = 100;
    const maxWidth = size - paddingX * 2;
    const maxHeight = size - paddingY * 2;

    const normalizeText = (s: string) => s.replace(/\r\n/g, "\n").trim();
    const baseLines = normalizeText(text).split("\n");
    const totalChars = text.length;

    // Auto-calculate optimal font size based on text length
    const calculateOptimalFontSize = (): number => {
      const minFontSize = 36;
      const maxFontSize = 72;

      if (totalChars <= 50) return maxFontSize;
      if (totalChars <= 100) return 64;
      if (totalChars <= 150) return 56;
      if (totalChars <= 200) return 50;
      if (totalChars <= 300) return 44;
      if (totalChars <= 400) return 40;
      return minFontSize;
    };

    let fontSize = calculateOptimalFontSize();
    const lineSpacing = 1.4;

    // Load custom font if available
    if (randomFont) {
      try {
        const loadedFont = await loadCustomFont(randomFont);
        if (loadedFont) {
          customFontName = `CustomFont-${randomFont.id}`;
          fontFamily = `"${customFontName}", "Kalpurush"`;
          await document.fonts.load(`400 ${fontSize}px "${customFontName}"`);
        }
      } catch (error) {
        console.error("Failed to load custom font, using default:", error);
      }
    }

    // Ensure all fonts are ready before drawing
    if (document.fonts?.load) {
      await document.fonts.load(`400 ${fontSize}px "Kalpurush"`);
      await document.fonts.load('400 30px "Kalpurush"');
      await document.fonts.ready;
    }

    const bgImg = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Background image failed to load"));
      img.src = backgroundSrc;
    });

    // Cover draw
    const scale = Math.max(size / bgImg.width, size / bgImg.height);
    const drawW = bgImg.width * scale;
    const drawH = bgImg.height * scale;
    const dx = (size - drawW) / 2;
    const dy = (size - drawH) / 2;
    ctx.drawImage(bgImg, dx, dy, drawW, drawH);

    // Theme overlay
    ctx.fillStyle = theme.overlay;
    ctx.fillRect(0, 0, size, size);

    const wrapLine = (line: string, font: string) => {
      ctx.font = font;
      const words = line.split(/(\s+)/).filter(Boolean);
      const out: string[] = [];
      let current = "";

      for (const w of words) {
        const next = current + w;
        if (ctx.measureText(next).width <= maxWidth || current.trim().length === 0) {
          current = next;
        } else {
          out.push(current.trimEnd());
          current = w.trimStart();
        }
      }
      if (current.trim().length) out.push(current.trimEnd());
      return out;
    };

    // Auto-fit: reduce font size if text doesn't fit
    let font = `400 ${fontSize}px ${fontFamily}`;
    let lines: string[] = [];
    let lineHeight = Math.round(fontSize * lineSpacing);
    let totalTextH = 0;

    while (fontSize >= 32) {
      font = `400 ${fontSize}px ${fontFamily}`;
      lines = [];

      for (const ln of baseLines) {
        if (ln.trim().length === 0) {
          lines.push("");
          continue;
        }
        lines.push(...wrapLine(ln, font));
      }

      lineHeight = Math.round(fontSize * lineSpacing);
      totalTextH = lines.length * lineHeight;

      if (totalTextH <= maxHeight) {
        break;
      }

      fontSize -= 2;
    }

    // Calculate startY based on position (using center as default)
    const startY = size / 2 - totalTextH / 2 + lineHeight / 2;

    // Draw text
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = theme.textColor;
    ctx.strokeStyle = theme.strokeColor;
    ctx.lineWidth = Math.max(3, Math.round(fontSize / 16));
    ctx.font = font;

    lines.forEach((ln, i) => {
      const y = startY + i * lineHeight;
      if (!ln) return;
      ctx.strokeText(ln, size / 2, y);
      ctx.fillText(ln, size / 2, y);
    });

    // Watermark (bottom-left)
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = '600 28px "Kalpurush"';
    ctx.fillStyle = theme.watermarkColor;
    ctx.fillText("biocaptionbangla.com", 32, size - 32);

    return canvas.toDataURL("image/png");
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
      const selectedMood = moods?.find((m) => m.name === mood);

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-bio-image`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session?.access_token}`,
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
          body: JSON.stringify({
            bioText: bioText.trim(),
            platform: platform && platform !== "any" ? platform : undefined,
            mood: selectedMood?.label || (mood && mood !== "any" ? mood : undefined),
            useGeminiTypography: isGeminiTypography,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.error || "ইমেজ তৈরি করতে সমস্যা হয়েছে");
        return;
      }

      const backgroundSrc = data.imageUrl as string | undefined;
      if (!backgroundSrc) {
        toast.error("ব্যাকগ্রাউন্ড ইমেজ পাওয়া যায়নি");
        return;
      }

      // If Gemini AI Typography is selected, use the image directly
      // Otherwise compose the image locally with Bengali typography
      let finalImage: string;
      if (isGeminiTypography) {
        finalImage = backgroundSrc;
      } else {
        finalImage = await composeBioImage({
          backgroundSrc,
          text: bioText.trim(),
        });
      }

      setGeneratedImage(finalImage);
      setUsedProvider(data.provider || "ai");
      if (data.remainingToday !== undefined) {
        setRemainingImages(data.remainingToday);
      }

      toast.success(
        data.remainingToday !== undefined
          ? `ইমেজ তৈরি হয়েছে! আজ আরো ${data.remainingToday}টি তৈরি করতে পারবেন`
          : "ইমেজ তৈরি হয়েছে!"
      );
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
      <Helmet prioritizeSeoTags>
        <title>ইমেজ জেনারেটর - বায়ো দিয়ে ইমেজ তৈরি করুন</title>
        <meta
          name="description"
          content="আপনার বায়ো, ক্যাপশন বা স্ট্যাটাস দিয়ে সুন্দর ও প্রফেশনাল ইমেজ তৈরি করুন। AI দিয়ে অটোমেটিক ব্যাকগ্রাউন্ড জেনারেট হবে।"
        />
        <link rel="canonical" href="https://biocaptionbangla.com/image-generator" />

        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://biocaptionbangla.com/image-generator" />
        <meta property="og:title" content="ইমেজ জেনারেটর - বায়ো দিয়ে ইমেজ তৈরি করুন" />
        <meta property="og:description" content="বায়ো/ক্যাপশন দিয়ে সুন্দর ইমেজ তৈরি করুন।" />
        <meta property="og:image" content="https://biocaptionbangla.com/og-image.png" />
        <meta property="og:locale" content="bn_BD" />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="ইমেজ জেনারেটর" />
        <meta name="twitter:description" content="বায়ো দিয়ে ইমেজ তৈরি করুন" />
        <meta name="twitter:image" content="https://biocaptionbangla.com/og-image.png" />
      </Helmet>

      <Navbar />

      {/* Hidden canvas for composing images */}
      <canvas ref={canvasRef} style={{ display: "none" }} />

      <main className="min-h-screen pt-16 sm:pt-20 pb-8 sm:pb-12 bg-gradient-to-br from-background via-secondary/20 to-background">
        {/* Hero Section */}
        <section className="container mx-auto px-3 sm:px-4 py-6 sm:py-8 md:py-12">
          <div className="text-center max-w-3xl mx-auto mb-6 sm:mb-10">
            <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-primary/10 border border-primary/20 mb-4 sm:mb-6 backdrop-blur-sm">
              <Wand2 className="w-3 h-3 sm:w-4 sm:h-4 text-primary animate-pulse" />
              <span className="text-xs sm:text-sm font-medium text-primary font-bengali-modern">AI পাওয়ারড ইমেজ জেনারেটর</span>
            </div>
            <h1 className="font-bengali-serif text-3xl sm:text-4xl md:text-6xl font-bold mb-4 sm:mb-5 leading-tight">
              <span className="bg-gradient-to-r from-primary via-accent to-primary bg-[length:200%_auto] bg-clip-text text-transparent animate-shimmer">
                বায়ো দিয়ে সুন্দর
              </span>
              <br className="hidden sm:block" />
              <span className="bg-gradient-to-r from-accent via-primary to-accent bg-[length:200%_auto] bg-clip-text text-transparent animate-shimmer" style={{ animationDelay: '0.5s' }}>
                ইমেজ তৈরি করুন
              </span>
            </h1>
            <p className="font-bengali-modern text-sm sm:text-base md:text-lg text-muted-foreground px-2 max-w-2xl mx-auto leading-relaxed">
              আপনার বায়ো, ক্যাপশন বা স্ট্যাটাস লিখুন — AI স্বয়ংক্রিয়ভাবে সুন্দর ব্যাকগ্রাউন্ড সহ ইমেজ তৈরি করে দেবে
            </p>
          </div>

          {/* Main Content */}
          <div className="grid lg:grid-cols-2 gap-4 sm:gap-6 md:gap-8 max-w-6xl mx-auto">
            {/* Left: Input Form */}
            <Card className="border-2 border-primary/10 shadow-xl bg-card/80 backdrop-blur">
              <CardContent className="p-4 sm:p-6 md:p-8 space-y-4 sm:space-y-6">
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

                {/* Image customization removed from UI - using defaults */}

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

                {remainingImages !== null && (
                  <p className="text-center text-sm text-muted-foreground">
                    আজ আরো {remainingImages}টি ইমেজ তৈরি করতে পারবেন
                  </p>
                )}

                {/* Tips */}
                <div className="p-3 sm:p-4 rounded-xl bg-secondary/50 border border-border">
                  <h4 className="font-semibold mb-2 text-sm">💡 টিপস</h4>
                  <ul className="text-xs text-muted-foreground space-y-1">
                    <li>• সংক্ষিপ্ত ও অর্থবহ বায়ো লিখুন (২-৩ লাইন সেরা)</li>
                    <li>• প্ল্যাটফর্ম সিলেক্ট করলে সেই অনুযায়ী ব্যাকগ্রাউন্ড আসবে</li>
                    <li>• না করলে র‍্যান্ডম সুন্দর ব্যাকগ্রাউন্ড দেওয়া হবে</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            {/* Right: Preview */}
            <Card className="border-2 border-primary/10 shadow-xl bg-card/80 backdrop-blur">
              <CardContent className="p-4 sm:p-6 md:p-8 flex flex-col">
                <Label className="text-base font-semibold flex items-center gap-2 mb-4">
                  <ImageIcon className="w-4 h-4 text-primary" />
                  প্রিভিউ
                </Label>

                {/* Image Preview Area */}
                <div className="flex-1 flex items-center justify-center rounded-xl border-2 border-dashed border-border bg-secondary/30 overflow-hidden p-2">
                  {generating ? (
                    <ImageGeneratorLoader message="AI ইমেজ তৈরি করছে..." />
                  ) : generatedImage ? (
                    <img
                      src={generatedImage}
                      alt="Generated Bio Image"
                      className="max-w-full max-h-[300px] sm:max-h-[350px] md:max-h-[450px] object-contain rounded-lg"
                    />
                  ) : (
                    <div className="text-center p-4 sm:p-8">
                      <div className="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-4 rounded-full bg-secondary flex items-center justify-center">
                        <ImageIcon className="w-6 h-6 sm:w-8 sm:h-8 text-muted-foreground" />
                      </div>
                      <p className="text-sm sm:text-base text-muted-foreground">
                        বায়ো লিখে "ইমেজ তৈরি করুন" বাটনে ক্লিক করুন
                      </p>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                {generatedImage && (
                  <div className="mt-4 space-y-3">
                    <div className="flex flex-wrap gap-2 sm:gap-3">
                      <Button onClick={handleDownload} className="flex-1 min-w-[80px]" variant="default" size="sm">
                        <Download className="w-4 h-4" />
                        <span className="hidden sm:inline ml-1">ডাউনলোড</span>
                      </Button>
                      <Button onClick={handleCopy} variant="outline" className="flex-1 min-w-[80px]" size="sm">
                        <Copy className="w-4 h-4" />
                        <span className="hidden sm:inline ml-1">কপি</span>
                      </Button>
                      <Button onClick={handleShare} variant="outline" className="flex-1 min-w-[80px]" size="sm">
                        <Share2 className="w-4 h-4" />
                        <span className="hidden sm:inline ml-1">শেয়ার</span>
                      </Button>
                    </div>
                    <Button
                      onClick={handleGenerate}
                      variant="secondary"
                      className="w-full"
                      size="sm"
                      disabled={generating}
                    >
                      <RefreshCw className="w-4 h-4" />
                      আবার তৈরি করুন
                    </Button>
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
                থিম, টেক্সট পজিশন ও স্টাইল কাস্টমাইজ করুন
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

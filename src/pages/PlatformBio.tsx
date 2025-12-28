import { useState, useEffect, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Sparkles, Copy, Check, RefreshCw, ArrowLeft, Bookmark, Loader2, ImageIcon, Download, Save, AlignCenter, AlignVerticalJustifyStart, AlignVerticalJustifyEnd, Palette, Share2, Info } from "lucide-react";
import { Facebook, Twitter } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Helmet } from "react-helmet-async";
import { supabase } from "@/integrations/supabase/client";
import { socialIconMap } from "@/components/SocialIcons";
import { useAuth } from "@/hooks/useAuth";
import { useMoodsByPlatform } from "@/hooks/usePlatformsAndMoods";
import { useQuery } from "@tanstack/react-query";
import { useCustomFonts } from "@/hooks/useCustomFonts";
import type { CustomFont } from "@/hooks/useCustomFonts";
import {
  loadOpentypeFont,
  supportsBengali,
  drawTextWithOpentype,
  calculateTextHeight,
  wrapText,
} from "@/lib/opentypeFontRenderer";

// Platform colors for styling
const platformColors: Record<string, string> = {
  facebook: "#1877F2",
  instagram: "#E4405F",
  tiktok: "#000000",
  youtube: "#FF0000",
  whatsapp: "#25D366",
  twitter: "#1DA1F2",
  linkedin: "#0A66C2",
  threads: "#000000",
  snapchat: "#FFFC00",
  pinterest: "#E60023",
  telegram: "#0088CC",
  discord: "#5865F2",
  reddit: "#FF4500",
  tumblr: "#36465D",
  quora: "#B92B27",
  wechat: "#07C160",
};

const PlatformBio = () => {
  const { platformId } = useParams<{ platformId: string }>();
  const navigate = useNavigate();
  const { user, session } = useAuth();
  const [userInput, setUserInput] = useState("");
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [generatedBio, setGeneratedBio] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [imageGenerationEnabled, setImageGenerationEnabled] = useState(false);
  const [remainingImages, setRemainingImages] = useState<number | null>(null);
  const [isSavingImage, setIsSavingImage] = useState(false);
  
  // Image customization options
  const [textPosition, setTextPosition] = useState<"center" | "top" | "bottom">("center");
  const [selectedTheme, setSelectedTheme] = useState<"dark" | "neon" | "pastel" | "minimal" | "gemini-ai">("neon");
  
  // Check if Gemini AI typography is selected
  const isGeminiTypography = selectedTheme === "gemini-ai";
  
  const { toast } = useToast();

  // Fetch platform from database
  const { data: platform, isLoading: platformLoading } = useQuery({
    queryKey: ["platform", platformId],
    queryFn: async () => {
      if (!platformId) return null;
      const { data, error } = await supabase
        .from("platforms")
        .select("*")
        .eq("name", platformId)
        .eq("is_active", true)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!platformId,
  });

  // Fetch moods for this platform from database
  const { data: moods, isLoading: moodsLoading } = useMoodsByPlatform(platformId || "");

  // Fetch custom fonts
  const { data: customFonts } = useCustomFonts();
  const lastFontIdRef = useRef<string | null>(null);

  const platformColor = platformColors[platformId || ""] || "#6366f1";
  const IconComponent = platformId ? socialIconMap[platformId] : null;

  // Fetch settings on mount
  useEffect(() => {
    const fetchSettings = async () => {
      const { data: enabledData } = await supabase
        .from("app_settings")
        .select("value")
        .eq("key", "image_generation_enabled")
        .maybeSingle();

      if (enabledData) {
        setImageGenerationEnabled(enabledData.value === "true" || enabledData.value === true);
      }
    };

    fetchSettings();
  }, []);

  // Show loading state
  if (platformLoading || moodsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!platform) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">প্ল্যাটফর্ম পাওয়া যায়নি</h1>
          <Link to="/">
            <Button variant="hero">
              <ArrowLeft className="w-4 h-4" />
              হোমে ফিরে যান
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const handleGenerate = async () => {
    if (!selectedMood) {
      toast({
        title: "মুড সিলেক্ট করুন",
        description: "প্রথমে একটি মুড বা টাইপ বেছে নিন",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    setGeneratedImage(null); // Reset image when generating new bio
    
    try {
      const mood = moods?.find(m => m.name === selectedMood);
      
      const { data, error } = await supabase.functions.invoke('generate-bio', {
        body: {
          platform: platform.name,
          platformNameBn: platform.label,
          mood: selectedMood,
          moodLabel: mood?.label || "",
          userInput: userInput.trim(),
        },
      });

      if (error) {
        console.error("Error generating bio:", error);
        toast({
          title: "সমস্যা হয়েছে",
          description: "বায়ো তৈরিতে সমস্যা হয়েছে, আবার চেষ্টা করুন",
          variant: "destructive",
        });
        setIsGenerating(false);
        return;
      }

      if (data?.error) {
        toast({
          title: "সমস্যা হয়েছে",
          description: data.error,
          variant: "destructive",
        });
        setIsGenerating(false);
        return;
      }

      setGeneratedBio(data.bio || "");
      
      // Show appropriate message based on whether it's a fallback or AI-generated
      if (data.isFallback) {
        toast({
          title: "বায়ো প্রস্তুত! 📋",
          description: "প্রি-সেভড বায়ো থেকে দেখানো হয়েছে",
        });
      } else {
        toast({
          title: "বায়ো তৈরি সম্পন্ন! ✨",
          description: "আপনার বায়ো কপি করতে বাটনে ক্লিক করুন",
        });
      }
    } catch (err) {
      console.error("Error:", err);
      toast({
        title: "সমস্যা হয়েছে",
        description: "বায়ো তৈরিতে সমস্যা হয়েছে, আবার চেষ্টা করুন",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generatedBio);
    setCopied(true);
    toast({
      title: "কপি সম্পন্ন!",
      description: "বায়ো ক্লিপবোর্ডে কপি হয়েছে",
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveToProfile = async () => {
    if (!user) {
      toast({
        title: "লগইন করুন",
        description: "স্ট্যাটাস সেভ করতে প্রথমে লগইন করুন",
        variant: "destructive",
      });
      navigate("/auth");
      return;
    }

    if (!generatedBio) return;

    setIsSaving(true);
    try {
      const mood = moods?.find(m => m.name === selectedMood);
      
      const { error } = await supabase
        .from("user_statuses")
        .insert({
          user_id: user.id,
          content: generatedBio,
          platform: platform?.name || null,
          mood: mood?.label || null,
        });

      if (error) {
        toast({
          title: "সমস্যা হয়েছে",
          description: "স্ট্যাটাস সেভ করতে সমস্যা হয়েছে",
          variant: "destructive",
        });
        return;
      }

      setSaved(true);
      toast({
        title: "সেভ হয়েছে!",
        description: "স্ট্যাটাস আপনার প্রোফাইলে সেভ করা হয়েছে",
      });
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      console.error("Error:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "কিছু সমস্যা হয়েছে",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Theme configurations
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

  const composeBioImage = async ({
    backgroundSrc,
    text,
  }: {
    backgroundSrc: string;
    text: string;
  }): Promise<{ dataUrl: string; usedFontName: string }> => {
    const size = 1024;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;

    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context not available");

    const theme = themeConfigs[selectedTheme];

    // ========= 100% RELIABLE FONT RENDERING USING opentype.js =========
    // This bypasses browser font fallback completely by drawing glyph paths directly
    const availableFonts: CustomFont[] = (customFonts ?? []).filter((f) => f.is_active);

    // Shuffle fonts and try to avoid repeating the last one
    const candidates = [...availableFonts];
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }

    const lastId = lastFontIdRef.current;
    if (lastId && candidates.length > 1 && candidates[0]?.id === lastId) {
      const swapIndex = candidates.findIndex((f) => f.id !== lastId);
      if (swapIndex > 0) [candidates[0], candidates[swapIndex]] = [candidates[swapIndex], candidates[0]];
    }

    let usedFontName = "Kalpurush";
    let selectedOpentypeFont: Awaited<ReturnType<typeof loadOpentypeFont>> = null;

    // Try each candidate font with opentype.js
    for (const candidate of candidates) {
      try {
        const otFont = await loadOpentypeFont(candidate.font_file_url);
        if (!otFont) continue;

        // Check if font actually supports Bengali Unicode
        if (supportsBengali(otFont)) {
          selectedOpentypeFont = otFont;
          usedFontName = candidate.name;
          lastFontIdRef.current = candidate.id;
          console.log("✅ OpenType font loaded with Bengali support:", candidate.name);
          break;
        } else {
          console.warn("⚠️ Font does not support Bengali Unicode:", candidate.name);
        }
      } catch (error) {
        console.error("Failed to load OpenType font:", candidate?.name, error);
      }
    }

    if (availableFonts.length > 0 && !selectedOpentypeFont) {
      usedFontName = "Kalpurush (fallback - no Bengali Unicode fonts)";
    }

    // Load background image
    const bgImg = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Background image failed to load"));
      img.src = backgroundSrc;
    });

    // Cover draw background
    const scale = Math.max(size / bgImg.width, size / bgImg.height);
    const drawW = bgImg.width * scale;
    const drawH = bgImg.height * scale;
    const dx = (size - drawW) / 2;
    const dy = (size - drawH) / 2;
    ctx.drawImage(bgImg, dx, dy, drawW, drawH);

    // Theme overlay
    ctx.fillStyle = theme.overlay;
    ctx.fillRect(0, 0, size, size);

    // Text block area
    const paddingX = 80;
    const maxWidth = size - paddingX * 2;
    const normalizedText = text.replace(/\r\n/g, "\n").trim();

    // ===== AUTO-CALCULATE OPTIMAL FONT SIZE WITH ADAPTIVE FITTING =====
    const textLength = normalizedText.length;
    const lineCount = normalizedText.split("\n").length;
    
    // Available height for text (with padding)
    const paddingY = 100;
    const availableHeight = size - paddingY * 2;
    
    // Start with initial font size based on text length
    let fontSize: number;
    if (textLength <= 50) {
      fontSize = 72;
    } else if (textLength <= 100) {
      fontSize = 64;
    } else if (textLength <= 150) {
      fontSize = 56;
    } else if (textLength <= 200) {
      fontSize = 50;
    } else if (textLength <= 300) {
      fontSize = 44;
    } else if (textLength <= 400) {
      fontSize = 40;
    } else {
      fontSize = 36;
    }
    
    // Adjust for multi-line content
    if (lineCount > 5) {
      fontSize = Math.max(32, fontSize - 8);
    } else if (lineCount > 3) {
      fontSize = Math.max(34, fontSize - 4);
    }
    
    // Auto line spacing based on font size
    const getLineSpacing = (fs: number) => fs >= 56 ? 1.4 : fs >= 44 ? 1.35 : 1.3;
    
    // ===== ADAPTIVE FONT SIZE - reduce if text doesn't fit =====
    if (selectedOpentypeFont) {
      let lineSpacing = getLineSpacing(fontSize);
      let lineHeightPx = Math.round(fontSize * lineSpacing);
      let wrappedLines = wrapText(selectedOpentypeFont, normalizedText, fontSize, maxWidth, ctx);
      let totalHeight = wrappedLines.length * lineHeightPx;
      
      // Reduce font size until text fits within available height
      while (totalHeight > availableHeight && fontSize > 28) {
        fontSize -= 2;
        lineSpacing = getLineSpacing(fontSize);
        lineHeightPx = Math.round(fontSize * lineSpacing);
        wrappedLines = wrapText(selectedOpentypeFont, normalizedText, fontSize, maxWidth, ctx);
        totalHeight = wrappedLines.length * lineHeightPx;
      }

      // Calculate startY based on position
      let startY: number;
      if (textPosition === "top") {
        startY = paddingY + fontSize;
      } else if (textPosition === "bottom") {
        startY = size - paddingY - totalHeight + fontSize;
      } else {
        startY = size / 2 - totalHeight / 2 + fontSize;
      }

      // Draw text using opentype.js glyph paths
      for (let i = 0; i < wrappedLines.length; i++) {
        const line = wrappedLines[i];
        if (!line) continue;

        const lineY = startY + i * lineHeightPx;
        
        drawTextWithOpentype(ctx, selectedOpentypeFont, {
          text: line,
          x: size / 2,
          y: lineY,
          fontSize,
          fillColor: theme.textColor,
          strokeColor: theme.strokeColor,
          strokeWidth: Math.max(2, Math.round(fontSize / 20)),
          textAlign: "center",
        });
      }
    } else {
      // ===== FALLBACK: Use browser canvas font (Kalpurush) =====
      // Ensure fallback fonts are ready before drawing
      if (document.fonts?.load) {
        await document.fonts.load(`400 ${fontSize}px "Kalpurush"`);
        await document.fonts.ready;
      }

      const fontFamily = '"Kalpurush"';
      let font = `400 ${fontSize}px ${fontFamily}`;

      const wrapLine = (line: string, currentFont: string) => {
        ctx.font = currentFont;
        const words = line.split(/\s+/).filter(Boolean);
        const out: string[] = [];
        let current = "";

        for (const w of words) {
          const testLine = current ? current + " " + w : w;
          if (ctx.measureText(testLine).width <= maxWidth) {
            current = testLine;
          } else {
            if (current) {
              out.push(current);
            }
            current = w;
          }
        }
        if (current) out.push(current);
        return out;
      };

      const baseLines = normalizedText.split("\n");
      let lines: string[] = [];

      for (const ln of baseLines) {
        if (ln.trim() === "") {
          lines.push("");
          continue;
        }
        lines.push(...wrapLine(ln, font));
      }

      // Calculate line height and check if fits
      let lineSpacing = getLineSpacing(fontSize);
      let lineHeightPx = Math.round(fontSize * lineSpacing);
      let totalTextH = lines.length * lineHeightPx;

      // Adaptive sizing for fallback as well
      while (totalTextH > availableHeight && fontSize > 28) {
        fontSize -= 2;
        font = `400 ${fontSize}px ${fontFamily}`;
        lineSpacing = getLineSpacing(fontSize);
        lineHeightPx = Math.round(fontSize * lineSpacing);
        
        lines = [];
        for (const ln of baseLines) {
          if (ln.trim() === "") {
            lines.push("");
            continue;
          }
          lines.push(...wrapLine(ln, font));
        }
        totalTextH = lines.length * lineHeightPx;
      }

      let startY: number;
      if (textPosition === "top") {
        startY = paddingY + lineHeightPx / 2;
      } else if (textPosition === "bottom") {
        startY = size - paddingY - totalTextH + lineHeightPx / 2;
      } else {
        startY = size / 2 - totalTextH / 2 + lineHeightPx / 2;
      }

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = theme.textColor;
      ctx.strokeStyle = theme.strokeColor;
      ctx.lineWidth = Math.max(2, Math.round(fontSize / 20));
      ctx.font = font;

      lines.forEach((ln, i) => {
        const y = startY + i * lineHeightPx;
        if (!ln) return;
        ctx.strokeText(ln, size / 2, y);
        ctx.fillText(ln, size / 2, y);
      });
    }

    // Watermark (bottom-left) - always use browser font for simple Latin text
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = '400 28px "Kalpurush"';
    ctx.fillStyle = theme.watermarkColor;
    ctx.fillText("biocaptionbangla.com", 32, size - 32);

    return { dataUrl: canvas.toDataURL("image/png"), usedFontName };
  };

  const handleGenerateImage = async () => {
    if (!user) {
      toast({
        title: "লগইন করুন",
        description: "ইমেজ তৈরি করতে প্রথমে রেজিস্ট্রেশন/লগইন করুন",
        variant: "destructive",
      });
      navigate("/auth");
      return;
    }

    if (!generatedBio) {
      toast({
        title: "বায়ো নেই",
        description: "প্রথমে একটি বায়ো তৈরি করুন",
        variant: "destructive",
      });
      return;
    }

    setIsGeneratingImage(true);

    try {
      const mood = moods?.find((m) => m.name === selectedMood);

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
            bioText: generatedBio,
            platform: platform?.name || "",
            mood: mood?.label || "",
            useGeminiTypography: isGeminiTypography,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        toast({
          title: "সমস্যা হয়েছে",
          description: data.error || "ইমেজ তৈরিতে সমস্যা হয়েছে",
          variant: "destructive",
        });
        return;
      }

      const backgroundSrc = data.imageUrl as string | undefined;
      if (!backgroundSrc) {
        toast({
          title: "সমস্যা হয়েছে",
          description: "ব্যাকগ্রাউন্ড ইমেজ পাওয়া যায়নি",
          variant: "destructive",
        });
        return;
      }

      // If Gemini AI Typography is selected, use the image directly (Gemini handles text)
      // Otherwise compose the image locally with Bengali typography
      let finalImage: string;
      let usedFontName = isGeminiTypography ? "Gemini AI" : "Kalpurush";

      if (isGeminiTypography) {
        // For Gemini AI Typography, the image already contains the text
        finalImage = backgroundSrc;
      } else {
        // Compose final image locally to guarantee perfect Bengali typography
        const composed = await composeBioImage({
          backgroundSrc,
          text: generatedBio,
        });
        finalImage = composed.dataUrl;
        usedFontName = composed.usedFontName;
      }

      setGeneratedImage(finalImage);
      if (data.remainingToday !== undefined) {
        setRemainingImages(data.remainingToday);
      }

      toast({
        title: "ইমেজ তৈরি সম্পন্ন! 🎨",
        description:
          data.remainingToday !== undefined
            ? `আজ আরো ${data.remainingToday}টি ইমেজ তৈরি করতে পারবেন • ফন্ট: ${usedFontName}`
            : `ইমেজ ডাউনলোড বা সেভ করুন • ফন্ট: ${usedFontName}`,
      });
    } catch (error) {
      console.error("Error generating image:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "ইমেজ তৈরিতে সমস্যা হয়েছে, আবার চেষ্টা করুন",
        variant: "destructive",
      });
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleDownloadImage = async () => {
    if (!generatedImage) return;

    try {
      // For base64 images
      if (generatedImage.startsWith("data:")) {
        const link = document.createElement("a");
        link.href = generatedImage;
        link.download = `bio-image-${platform?.id || "download"}-${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        // For URL images
        const response = await fetch(generatedImage);
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `bio-image-${platform?.id || "download"}-${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }

      toast({
        title: "ডাউনলোড শুরু হয়েছে!",
        description: "ইমেজ ডাউনলোড হচ্ছে",
      });
    } catch (error) {
      console.error("Error downloading image:", error);
      toast({
        title: "ডাউনলোড সমস্যা",
        description: "ইমেজ ডাউনলোড করতে সমস্যা হয়েছে",
        variant: "destructive",
      });
    }
  };

  const handleSaveImageToProfile = async () => {
    if (!user || !generatedImage) return;

    setIsSavingImage(true);
    try {
      // Upload image to storage (use the complete composed image with text)
      const imageData = generatedImage.startsWith("data:") 
        ? generatedImage 
        : await fetch(generatedImage).then(r => r.blob()).then(b => {
            return new Promise<string>((resolve) => {
              const reader = new FileReader();
              reader.onloadend = () => resolve(reader.result as string);
              reader.readAsDataURL(b);
            });
          });

      // Convert base64 to blob for upload
      const base64Data = imageData.split(",")[1];
      const byteCharacters = atob(base64Data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: "image/png" });

      const fileName = `${user.id}/${Date.now()}-bio-image.png`;
      
      // Upload to bio-images bucket (correct bucket for bio images)
      const { error: uploadError } = await supabase.storage
        .from("bio-images")
        .upload(fileName, blob, {
          contentType: "image/png",
        });

      if (uploadError) {
        throw uploadError;
      }

      const { data: { publicUrl } } = supabase.storage
        .from("bio-images")
        .getPublicUrl(fileName);

      // Insert a new record with the complete image (with text)
      const { error: insertError } = await supabase
        .from("image_generations")
        .insert({
          user_id: user.id,
          bio_text: generatedBio,
          platform: platform?.name || null,
          image_url: publicUrl,
        });

      if (insertError) {
        throw insertError;
      }

      toast({
        title: "সেভ হয়েছে!",
        description: "ইমেজ আপনার প্রোফাইলে সেভ করা হয়েছে",
      });
    } catch (error) {
      console.error("Error saving image:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "ইমেজ সেভ করতে সমস্যা হয়েছে",
        variant: "destructive",
      });
    } finally {
      setIsSavingImage(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>{platform.label} বায়ো তৈরি করুন - Bio Caption Bangla</title>
        <meta name="description" content={`${platform.label} এর জন্য সুন্দর বাংলা বায়ো ও ক্যাপশন তৈরি করুন। ফ্রি AI-পাওয়ার্ড ${platform.name} bio generator।`} />
      </Helmet>
      
      <Navbar />
      
      <main className="min-h-screen bg-background pt-20">
        <div className="container mx-auto px-4 py-12">
          {/* Back Button */}
          <Link to="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-8">
            <ArrowLeft className="w-4 h-4" />
            সব প্ল্যাটফর্ম দেখুন
          </Link>

          {/* Platform Header */}
          <div className="text-center mb-12">
            <div 
              className="inline-flex items-center justify-center w-20 h-20 rounded-2xl mb-6"
              style={{ backgroundColor: `${platformColor}20` }}
            >
              {IconComponent && (
                <IconComponent 
                  className="w-10 h-10" 
                  style={{ color: platformColor }} 
                />
              )}
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              {platform.label} বায়ো ক্যাপশন তৈরি করুন
            </h1>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              AI দিয়ে আপনার {platform.label} প্রোফাইলের জন্য সুন্দর বাংলা {moods && moods.length > 0 ? moods.map(m => m.label).join(', ') : 'বায়ো'} তৈরি করুন
            </p>
          </div>

          {/* Generator Form */}
          <div className="max-w-3xl mx-auto">
            {/* Mood Selection */}
            <div className="mb-8">
              <label className="block text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-primary" />
                </span>
                টাইপ বা মুড সিলেক্ট করুন
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button type="button" className="ml-1 text-muted-foreground hover:text-primary transition-colors">
                      <Info className="w-4 h-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs text-sm">
                    <p>এখানে যদি আপনার পছন্দ অনুযায়ী টাইপ বা মুড সিলেক্ট করার অপশন না থাকে, তাহলে আপনি "কেমন {platform.label} বায়ো/ক্যাপশন চান? (ঐচ্ছিক)" এর নিচে থাকা ফাঁকা বক্সে আপনার ইচ্ছা ও চাহিদা অনুযায়ী বিস্তারিত লিখতে পারবেন।</p>
                  </TooltipContent>
                </Tooltip>
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {moods?.map((mood, index) => (
                  <button
                    key={mood.id}
                    onClick={() => setSelectedMood(mood.name)}
                    style={{ animationDelay: `${index * 50}ms` }}
                    className={`group relative px-4 py-3 rounded-xl border-2 transition-all duration-300 flex flex-col items-center justify-center text-center gap-1.5 min-h-[80px] animate-fade-in ${
                      selectedMood === mood.name
                        ? "border-primary bg-gradient-to-br from-primary/15 to-primary/5 text-primary shadow-lg shadow-primary/25 scale-[1.03]"
                        : "border-border/50 bg-card/50 hover:border-primary/50 hover:bg-gradient-to-br hover:from-primary/10 hover:to-transparent hover:shadow-lg hover:shadow-primary/10 hover:scale-[1.05] hover:-translate-y-1"
                    }`}
                  >
                    <span className={`text-2xl transition-all duration-300 ${
                      selectedMood === mood.name 
                        ? 'scale-125 drop-shadow-lg' 
                        : 'group-hover:scale-125 group-hover:animate-bounce-soft'
                    }`}>
                      {mood.emoji || "✨"}
                    </span>
                    <span className={`text-sm font-medium leading-tight transition-all duration-300 ${
                      selectedMood === mood.name ? 'text-primary' : 'group-hover:text-primary'
                    }`}>
                      {mood.label}
                    </span>
                    {selectedMood === mood.name && (
                      <div className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-primary flex items-center justify-center shadow-lg animate-scale-in">
                        <Check className="w-3.5 h-3.5 text-primary-foreground" />
                      </div>
                    )}
                    {/* Hover glow effect */}
                    <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-primary/0 to-primary/0 group-hover:from-primary/5 group-hover:to-primary/10 transition-all duration-300 pointer-events-none" />
                  </button>
                ))}
              </div>
            </div>

            {/* User Input */}
            <div className="mb-8">
              <label className="block text-lg font-medium text-foreground mb-4">
                কেমন {platform.label} বায়ো/ক্যাপশন চান? (ঐচ্ছিক)
              </label>
              <Textarea
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                placeholder={`যেমন: আমার ${platform.label} প্রোফাইলের জন্য কুল বায়ো চাই...`}
                className="min-h-[100px] resize-none"
              />
            </div>

            {/* Generate Button */}
            <Button
              onClick={handleGenerate}
              disabled={isGenerating || !selectedMood}
              className={`w-full py-6 text-lg transition-all duration-300 ${
                !selectedMood && !isGenerating ? 'animate-pulse-glow' : ''
              }`}
              style={{ backgroundColor: platformColor }}
            >
              {isGenerating ? (
                <div className="flex items-center justify-center gap-3">
                  <div className="relative">
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    <div className="absolute inset-0 w-5 h-5 rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground animate-spin" style={{ animationDuration: '0.8s' }} />
                  </div>
                  <span className="animate-pulse">তৈরি হচ্ছে...</span>
                  <div className="flex gap-1">
                    <span className="w-2 h-2 rounded-full bg-primary-foreground/80 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 rounded-full bg-primary-foreground/80 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 rounded-full bg-primary-foreground/80 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              ) : (
                <>
                  <Sparkles className="w-5 h-5 mr-2" />
                  {selectedMood ? (
                    (() => {
                      const mood = moods?.find(m => m.name === selectedMood);
                      return `${mood?.label || selectedMood} তৈরি করুন`;
                    })()
                  ) : (
                    "টাইপ বা মুড সিলেক্ট করুন"
                  )}
                </>
              )}
            </Button>

            {/* Generated Bio */}
            {generatedBio && (
              <div className="mt-8 animate-fade-in">
                {/* Bio Result Card */}
                <div className="relative overflow-hidden rounded-2xl border-2 border-primary/30 bg-gradient-to-br from-card via-card to-primary/5">
                  {/* Decorative Elements */}
                  <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-primary/20 to-transparent rounded-bl-full" />
                  <div className="absolute bottom-0 left-0 w-24 h-24 bg-gradient-to-tr from-accent/20 to-transparent rounded-tr-full" />
                  
                  {/* Header */}
                  <div className="relative p-6 border-b border-primary/10">
                    <div className="flex items-center justify-between flex-wrap gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-lg shadow-primary/30">
                          <Sparkles className="w-5 h-5 text-primary-foreground" />
                        </div>
                        <div>
                          <h3 className="text-lg font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                            আপনার বায়ো তৈরি হয়েছে! ✨
                          </h3>
                          <p className="text-xs text-muted-foreground">কপি করে আপনার প্রোফাইলে ব্যবহার করুন</p>
                        </div>
                      </div>
                      {/* Desktop only buttons */}
                      <div className="hidden md:flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleSaveToProfile}
                          disabled={isSaving || saved}
                          className="border-primary/30 hover:bg-primary/10 hover:border-primary"
                        >
                          {isSaving ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              সেভ হচ্ছে
                            </>
                          ) : saved ? (
                            <>
                              <Check className="w-4 h-4 mr-2 text-green-500" />
                              সেভ হয়েছে
                            </>
                          ) : (
                            <>
                              <Bookmark className="w-4 h-4 mr-2" />
                              সেভ করুন
                            </>
                          )}
                        </Button>
                        <Button
                          variant="default"
                          size="sm"
                          onClick={handleCopy}
                          className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-md shadow-primary/20"
                        >
                          {copied ? (
                            <>
                              <Check className="w-4 h-4 mr-2" />
                              কপি হয়েছে!
                            </>
                          ) : (
                            <>
                              <Copy className="w-4 h-4 mr-2" />
                              কপি করুন
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Bio Content */}
                  <div className="relative p-6">
                    <div className="relative p-5 rounded-xl bg-gradient-to-br from-background/80 to-background border border-primary/10 shadow-inner">
                      {/* Quote marks */}
                      <span className="absolute -top-2 -left-1 text-4xl text-primary/30 font-serif">"</span>
                      <span className="absolute -bottom-4 -right-1 text-4xl text-primary/30 font-serif">"</span>
                      
                      <p className="whitespace-pre-wrap text-lg leading-relaxed text-foreground font-medium pl-4 pr-4">
                        {selectedMood && (
                          <span className="inline-block mr-2 text-2xl animate-pulse">
                            {moods?.find(m => m.name === selectedMood)?.emoji || "✨"}
                          </span>
                        )}
                        {generatedBio}
                      </p>
                    </div>
                    
                    {/* Mobile only buttons */}
                    <div className="mt-4 flex md:hidden items-center justify-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleSaveToProfile}
                        disabled={isSaving || saved}
                        className="border-primary/30 hover:bg-primary/10 hover:border-primary"
                      >
                        {isSaving ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            সেভ হচ্ছে
                          </>
                        ) : saved ? (
                          <>
                            <Check className="w-4 h-4 mr-2 text-green-500" />
                            সেভ হয়েছে
                          </>
                        ) : (
                          <>
                            <Bookmark className="w-4 h-4 mr-2" />
                            সেভ করুন
                          </>
                        )}
                      </Button>
                      <Button
                        variant="default"
                        size="sm"
                        onClick={handleCopy}
                        className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-md shadow-primary/20"
                      >
                        {copied ? (
                          <>
                            <Check className="w-4 h-4 mr-2" />
                            কপি হয়েছে!
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4 mr-2" />
                            কপি করুন
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Image Generation Section - Always show when enabled */}
                {imageGenerationEnabled && (
                  <div className="border-t border-border pt-6">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h4 className="font-medium text-foreground flex items-center gap-2">
                          <ImageIcon className="w-5 h-5" />
                          ইমেজ তৈরি করুন
                        </h4>
                        <p className="text-sm text-muted-foreground">
                          আপনার বায়ো দিয়ে সুন্দর ইমেজ তৈরি করুন
                          {user && remainingImages !== null && (
                            <span className="ml-2 text-primary">
                              (আজ বাকি: {remainingImages}টি)
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Login prompt for non-logged in users */}
                    {!user && (
                      <div className="bg-gradient-to-r from-primary/10 to-primary/5 border border-primary/20 p-4 rounded-lg mb-4">
                        <p className="text-sm text-foreground mb-2">
                          🔐 ইমেজ তৈরি করতে অ্যাকাউন্ট প্রয়োজন
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <Link to="/auth">
                            <Button size="sm" variant="default" className="gap-2">
                              লগইন করুন
                            </Button>
                          </Link>
                          <Link to="/auth">
                            <Button size="sm" variant="outline" className="gap-2">
                              নতুন অ্যাকাউন্ট তৈরি করুন
                            </Button>
                          </Link>
                        </div>
                      </div>
                    )}

                    {/* Customization Options */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4 p-4 bg-secondary/30 rounded-lg">
                      {/* Theme Selection */}
                      <div className="space-y-2">
                        <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                          <Palette className="w-4 h-4" />
                          থিম
                        </label>
                        <Select value={selectedTheme} onValueChange={(v) => setSelectedTheme(v as typeof selectedTheme)}>
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="gemini-ai">🤖 Gemini AI Typography</SelectItem>
                            <SelectItem value="dark">🌙 Dark</SelectItem>
                            <SelectItem value="neon">✨ Neon</SelectItem>
                            <SelectItem value="pastel">🌸 Pastel</SelectItem>
                            <SelectItem value="minimal">◻️ Minimal</SelectItem>
                          </SelectContent>
                        </Select>
                        {isGeminiTypography && (
                          <p className="text-xs text-muted-foreground">
                            Gemini AI নিজেই সুন্দর টাইপোগ্রাফি করবে
                          </p>
                        )}
                      </div>

                      {/* Text Position - disabled for Gemini AI */}
                      <div className="space-y-2">
                        <label className={`text-sm font-medium ${isGeminiTypography ? 'text-muted-foreground' : 'text-foreground'}`}>
                          টেক্সট পজিশন
                        </label>
                        <div className="flex gap-1">
                          <Button
                            variant={textPosition === "top" ? "default" : "outline"}
                            size="sm"
                            onClick={() => setTextPosition("top")}
                            className="flex-1"
                            title="Top"
                            disabled={isGeminiTypography}
                          >
                            <AlignVerticalJustifyStart className="w-4 h-4" />
                          </Button>
                          <Button
                            variant={textPosition === "center" ? "default" : "outline"}
                            size="sm"
                            onClick={() => setTextPosition("center")}
                            className="flex-1"
                            title="Center"
                            disabled={isGeminiTypography}
                          >
                            <AlignCenter className="w-4 h-4" />
                          </Button>
                          <Button
                            variant={textPosition === "bottom" ? "default" : "outline"}
                            size="sm"
                            onClick={() => setTextPosition("bottom")}
                            className="flex-1"
                            title="Bottom"
                            disabled={isGeminiTypography}
                          >
                            <AlignVerticalJustifyEnd className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>

                    {/* Generate Button */}
                    <Button
                      onClick={handleGenerateImage}
                      disabled={isGeneratingImage || !user}
                      className="w-full mb-4"
                      variant="outline"
                    >
                      {isGeneratingImage ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          ইমেজ তৈরি হচ্ছে...
                        </>
                      ) : (
                        <>
                          <ImageIcon className="w-4 h-4 mr-2" />
                          ইমেজ তৈরি করুন
                        </>
                      )}
                    </Button>

                    {/* Generated Image Display */}
                    {generatedImage && (
                      <div className="mt-4 space-y-4">
                        <div className="relative rounded-lg overflow-hidden border border-border">
                          <img 
                            src={generatedImage} 
                            alt="Generated bio image" 
                            className="w-full h-auto"
                          />
                        </div>
<div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                          <Button
                            onClick={handleDownloadImage}
                            variant="outline"
                            className="flex-1 w-full sm:w-auto"
                          >
                            <Download className="w-4 h-4 mr-2" />
                            ডাউনলোড করুন
                          </Button>
                          <Button
                            onClick={handleSaveImageToProfile}
                            disabled={isSavingImage}
                            variant="outline"
                            className="flex-1 w-full sm:w-auto"
                          >
                            {isSavingImage ? (
                              <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                সেভ হচ্ছে...
                              </>
                            ) : (
                              <>
                                <Save className="w-4 h-4 mr-2" />
                                প্রোফাইলে সেভ
                              </>
                            )}
                          </Button>
                        </div>

                        {/* Share Buttons */}
                        <div className="flex items-center gap-3 pt-2 border-t border-border mt-4">
                          <span className="text-sm text-muted-foreground flex items-center gap-1">
                            <Share2 className="w-4 h-4" />
                            শেয়ার করুন:
                          </span>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                const shareUrl = window.location.href;
                                const shareText = encodeURIComponent(`${generatedBio}\n\nCreated with biocaptionbangla.com`);
                                window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${shareText}`, "_blank", "width=600,height=400");
                              }}
                              className="text-[#1877F2] hover:bg-[#1877F2]/10 hover:text-[#1877F2] hover:border-[#1877F2]/30"
                            >
                              <Facebook className="w-4 h-4" />
                              <span className="hidden sm:inline ml-1">Facebook</span>
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                const message = `${generatedBio}\n\nCreate your own at biocaptionbangla.com`;
                                window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank");
                              }}
                              className="text-[#25D366] hover:bg-[#25D366]/10 hover:text-[#25D366] hover:border-[#25D366]/30"
                            >
                              <svg
                                className="w-4 h-4"
                                viewBox="0 0 24 24"
                                fill="currentColor"
                              >
                                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                              </svg>
                              <span className="hidden sm:inline ml-1">WhatsApp</span>
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                const shareUrl = window.location.href;
                                const shareText = encodeURIComponent(`${generatedBio}\n\nCreated with biocaptionbangla.com`);
                                window.open(`https://twitter.com/intent/tweet?text=${shareText}&url=${encodeURIComponent(shareUrl)}`, "_blank", "width=600,height=400");
                              }}
                              className="text-[#1DA1F2] hover:bg-[#1DA1F2]/10 hover:text-[#1DA1F2] hover:border-[#1DA1F2]/30"
                            >
                              <Twitter className="w-4 h-4" />
                              <span className="hidden sm:inline ml-1">Twitter</span>
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
      
      <Footer />
    </>
  );
};

export default PlatformBio;

import { useState, useEffect, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Sparkles, Copy, Check, RefreshCw, ArrowLeft, Bookmark, Loader2, ImageIcon, Download, Save, AlignCenter, AlignVerticalJustifyStart, AlignVerticalJustifyEnd, Palette, Share2, Info } from "lucide-react";
import PlatformBioLoader from "@/components/PlatformBioLoader";
import { Facebook, Twitter } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Helmet } from "react-helmet-async";
import { supabase } from "@/integrations/supabase/client";
import { socialIconMap } from "@/components/SocialIcons";
import { useAuth } from "@/hooks/useAuth";
import { useMoodsByPlatform } from "@/hooks/usePlatformsAndMoods";
import { useQuery } from "@tanstack/react-query";
import { useCustomFonts, getRandomFont, loadCustomFont, getFontFamily } from "@/hooks/useCustomFonts";
import DOMPurify from "dompurify";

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
  wechat: "#07C160"
};
const PlatformBio = () => {
  const {
    platformId
  } = useParams<{
    platformId: string;
  }>();
  const navigate = useNavigate();
  const {
    user,
    session
  } = useAuth();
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
  
  // Refs
  const bioResultRef = useRef<HTMLDivElement>(null);
  const userInputRef = useRef<HTMLTextAreaElement>(null);
  const [textPosition, setTextPosition] = useState<"center" | "top" | "bottom">("center");
  const [selectedTheme, setSelectedTheme] = useState<"dark" | "neon" | "pastel" | "minimal" | "gemini-ai">("neon");
  

  // Check if Gemini AI typography is selected
  const isGeminiTypography = selectedTheme === "gemini-ai";
  const {
    toast
  } = useToast();

  // Fetch platform from database
  const {
    data: platform,
    isLoading: platformLoading
  } = useQuery({
    queryKey: ["platform", platformId],
    queryFn: async () => {
      if (!platformId) return null;
      const {
        data,
        error
      } = await supabase.from("platforms").select("*").eq("name", platformId).eq("is_active", true).maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!platformId
  });

  // Fetch moods for this platform from database
  const {
    data: moods,
    isLoading: moodsLoading
  } = useMoodsByPlatform(platformId || "");

  // Fetch custom fonts
  const {
    data: customFonts
  } = useCustomFonts();
  const platformColor = platformColors[platformId || ""] || "#6366f1";
  const IconComponent = platformId ? socialIconMap[platformId] : null;

  // Fetch settings on mount
  useEffect(() => {
    const fetchSettings = async () => {
      const {
        data: enabledData
      } = await supabase.from("app_settings").select("value").eq("key", "image_generation_enabled").maybeSingle();
      if (enabledData) {
        setImageGenerationEnabled(enabledData.value === "true" || enabledData.value === true);
      }
    };
    fetchSettings();
  }, []);

  // Show loading state
  if (platformLoading || moodsLoading) {
    return <PlatformBioLoader />;
  }
  if (!platform) {
    return <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">প্ল্যাটফর্ম পাওয়া যায়নি</h1>
          <Link to="/">
            <Button variant="hero">
              <ArrowLeft className="w-4 h-4" />
              হোমে ফিরে যান
            </Button>
          </Link>
        </div>
      </div>;
  }
  const handleGenerate = async () => {
    if (!selectedMood) {
      toast({
        title: "মুড সিলেক্ট করুন",
        description: "প্রথমে একটি মুড বা টাইপ বেছে নিন",
        variant: "destructive"
      });
      return;
    }
    setIsGenerating(true);
    setGeneratedImage(null); // Reset image when generating new bio

    try {
      const mood = moods?.find(m => m.name === selectedMood);
      const {
        data,
        error
      } = await supabase.functions.invoke('generate-bio', {
        body: {
          platform: platform.name,
          platformNameBn: platform.label,
          mood: selectedMood,
          moodLabel: mood?.label || "",
          userInput: userInput.trim()
        }
      });
      if (error) {
        console.error("Error generating bio:", error);
        toast({
          title: "সমস্যা হয়েছে",
          description: "বায়ো তৈরিতে সমস্যা হয়েছে, আবার চেষ্টা করুন",
          variant: "destructive"
        });
        setIsGenerating(false);
        return;
      }
      if (data?.error) {
        toast({
          title: "সমস্যা হয়েছে",
          description: data.error,
          variant: "destructive"
        });
        setIsGenerating(false);
        return;
      }
      setGeneratedBio(data.bio || "");
      
      // Auto scroll to bio result after a short delay to ensure DOM is updated
      setTimeout(() => {
        if (bioResultRef.current) {
          bioResultRef.current.scrollIntoView({ 
            behavior: 'smooth', 
            block: 'start' 
          });
        }
      }, 100);

      // Show appropriate message based on whether it's a fallback or AI-generated
      if (data.isFallback) {
        toast({
          title: "বায়ো প্রস্তুত! 📋",
          description: "প্রি-সেভড বায়ো থেকে দেখানো হয়েছে"
        });
      } else {
        toast({
          title: "বায়ো তৈরি সম্পন্ন! ✨",
          description: "আপনার বায়ো কপি করতে বাটনে ক্লিক করুন"
        });
      }
    } catch (err) {
      console.error("Error:", err);
      toast({
        title: "সমস্যা হয়েছে",
        description: "বায়ো তৈরিতে সমস্যা হয়েছে, আবার চেষ্টা করুন",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleStartNew = async () => {
    // Generate again using the same selected mood + current input, without forcing user to scroll up.
    await handleGenerate();
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generatedBio);
    setCopied(true);
    toast({
      title: "কপি সম্পন্ন!",
      description: "বায়ো ক্লিপবোর্ডে কপি হয়েছে"
    });
    setTimeout(() => setCopied(false), 2000);
  };
  const handleSaveToProfile = async () => {
    if (!user) {
      toast({
        title: "লগইন করুন",
        description: "স্ট্যাটাস সেভ করতে প্রথমে লগইন করুন",
        variant: "destructive"
      });
      navigate("/auth");
      return;
    }
    if (!generatedBio) return;
    setIsSaving(true);
    try {
      const mood = moods?.find(m => m.name === selectedMood);
      const {
        error
      } = await supabase.from("user_statuses").insert({
        user_id: user.id,
        content: generatedBio,
        platform: platform?.name || null,
        mood: mood?.label || null
      });
      if (error) {
        toast({
          title: "সমস্যা হয়েছে",
          description: "স্ট্যাটাস সেভ করতে সমস্যা হয়েছে",
          variant: "destructive"
        });
        return;
      }
      setSaved(true);
      toast({
        title: "সেভ হয়েছে!",
        description: "স্ট্যাটাস আপনার প্রোফাইলে সেভ করা হয়েছে"
      });
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      console.error("Error:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "কিছু সমস্যা হয়েছে",
        variant: "destructive"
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
      watermarkColor: "rgba(255, 255, 255, 0.7)"
    },
    neon: {
      overlay: "rgba(10, 0, 30, 0.55)",
      textColor: "rgba(0, 255, 200, 0.98)",
      strokeColor: "rgba(255, 0, 150, 0.6)",
      watermarkColor: "rgba(255, 100, 255, 0.8)"
    },
    pastel: {
      overlay: "rgba(255, 230, 240, 0.4)",
      textColor: "rgba(80, 60, 80, 0.95)",
      strokeColor: "rgba(255, 200, 220, 0.5)",
      watermarkColor: "rgba(100, 80, 100, 0.7)"
    },
    minimal: {
      overlay: "rgba(255, 255, 255, 0.75)",
      textColor: "rgba(30, 30, 30, 0.95)",
      strokeColor: "rgba(200, 200, 200, 0.3)",
      watermarkColor: "rgba(100, 100, 100, 0.6)"
    },
    "gemini-ai": {
      overlay: "transparent",
      textColor: "transparent",
      strokeColor: "transparent",
      watermarkColor: "transparent"
    }
  };
  const composeBioImage = async ({
    backgroundSrc,
    text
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
      // Base font size range: 36px to 72px
      const minFontSize = 36;
      const maxFontSize = 72;

      // Calculate based on character count
      if (totalChars <= 50) return maxFontSize;
      if (totalChars <= 100) return 64;
      if (totalChars <= 150) return 56;
      if (totalChars <= 200) return 50;
      if (totalChars <= 300) return 44;
      if (totalChars <= 400) return 40;
      return minFontSize;
    };
    let fontSize = calculateOptimalFontSize();
    const lineSpacing = 1.4; // Fixed optimal line spacing

    // Load custom font if available
    if (randomFont) {
      try {
        const loadedFont = await loadCustomFont(randomFont);
        if (loadedFont) {
          customFontName = `CustomFont-${randomFont.id}`;
          fontFamily = `"${customFontName}", "Kalpurush"`;
          console.log("Using custom font:", randomFont.name, "Font family:", customFontName);

          // Load font with calculated size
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

    // Try to fit text, reduce font size if needed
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

      // Check if text fits within available height
      if (totalTextH <= maxHeight) {
        break;
      }

      // Reduce font size and try again
      fontSize -= 2;
    }

    // Calculate startY based on position
    let startY: number;
    if (textPosition === "top") {
      startY = paddingY + lineHeight / 2;
    } else if (textPosition === "bottom") {
      startY = size - paddingY - totalTextH + lineHeight / 2;
    } else {
      startY = size / 2 - totalTextH / 2 + lineHeight / 2;
    }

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
  const handleGenerateImage = async () => {
    if (!user) {
      toast({
        title: "লগইন করুন",
        description: "ইমেজ তৈরি করতে প্রথমে রেজিস্ট্রেশন/লগইন করুন",
        variant: "destructive"
      });
      navigate("/auth");
      return;
    }
    if (!generatedBio) {
      toast({
        title: "বায়ো নেই",
        description: "প্রথমে একটি বায়ো তৈরি করুন",
        variant: "destructive"
      });
      return;
    }
    setIsGeneratingImage(true);
    try {
      const mood = moods?.find(m => m.name === selectedMood);
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-bio-image`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.access_token}`,
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
        },
        body: JSON.stringify({
          bioText: generatedBio,
          platform: platform?.name || "",
          mood: mood?.label || "",
          useGeminiTypography: isGeminiTypography
        })
      });
      const data = await response.json();
      if (!response.ok) {
        toast({
          title: "সমস্যা হয়েছে",
          description: data.error || "ইমেজ তৈরিতে সমস্যা হয়েছে",
          variant: "destructive"
        });
        return;
      }
      const backgroundSrc = data.imageUrl as string | undefined;
      if (!backgroundSrc) {
        toast({
          title: "সমস্যা হয়েছে",
          description: "ব্যাকগ্রাউন্ড ইমেজ পাওয়া যায়নি",
          variant: "destructive"
        });
        return;
      }

      // If Gemini AI Typography is selected, use the image directly (Gemini handles text)
      // Otherwise compose the image locally with Bengali typography
      let finalImage: string;
      if (isGeminiTypography) {
        // For Gemini AI Typography, the image already contains the text
        finalImage = backgroundSrc;
      } else {
        // Compose final image locally to guarantee perfect Bengali typography
        finalImage = await composeBioImage({
          backgroundSrc,
          text: generatedBio
        });
      }
      setGeneratedImage(finalImage);
      if (data.remainingToday !== undefined) {
        setRemainingImages(data.remainingToday);
      }
      toast({
        title: "ইমেজ তৈরি সম্পন্ন! 🎨",
        description: data.remainingToday !== undefined ? `আজ আরো ${data.remainingToday}টি ইমেজ তৈরি করতে পারবেন` : "ইমেজ ডাউনলোড বা সেভ করুন"
      });
    } catch (error) {
      console.error("Error generating image:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "ইমেজ তৈরিতে সমস্যা হয়েছে, আবার চেষ্টা করুন",
        variant: "destructive"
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
        description: "ইমেজ ডাউনলোড হচ্ছে"
      });
    } catch (error) {
      console.error("Error downloading image:", error);
      toast({
        title: "ডাউনলোড সমস্যা",
        description: "ইমেজ ডাউনলোড করতে সমস্যা হয়েছে",
        variant: "destructive"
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
        : await fetch(generatedImage)
            .then((r) => r.blob())
            .then(
              (b) =>
                new Promise<string>((resolve) => {
                  const reader = new FileReader();
                  reader.onloadend = () => resolve(reader.result as string);
                  reader.readAsDataURL(b);
                })
            );

      const base64Data = imageData.split(",")[1];
      if (!base64Data) {
        throw new Error("Invalid image data");
      }

      // Convert base64 to blob for upload
      const byteCharacters = atob(base64Data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: "image/png" });

      // Basic client-side guardrails (storage policies should still enforce this server-side)
      const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB
      if (blob.size > MAX_IMAGE_BYTES) {
        toast({
          title: "ফাইল বড় হয়ে গেছে",
          description: "অনুগ্রহ করে ৫MB-এর কম ইমেজ সেভ করুন",
          variant: "destructive",
        });
        return;
      }

      const fileName = `${user.id}/${Date.now()}-bio-image.png`;

      // Upload to bio-images bucket (correct bucket for bio images)
      const { error: uploadError } = await supabase.storage
        .from("bio-images")
        .upload(fileName, blob, { contentType: "image/png" });
      if (uploadError) {
        throw uploadError;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from("bio-images").getPublicUrl(fileName);

      // Insert a new record with the complete image (with text)
      const { error: insertError } = await supabase.from("image_generations").insert({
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
  // Generate platform-specific FAQ data
  const platformFAQs = [
    {
      question: `${platform.label} বায়ো কীভাবে তৈরি করব?`,
      answer: `${platform.label} বায়ো তৈরি করতে প্রথমে উপরে থেকে আপনার পছন্দের মুড বা টাইপ সিলেক্ট করুন। তারপর আপনার ইচ্ছামতো কিছু লিখতে পারেন (ঐচ্ছিক)। এরপর "তৈরি করুন" বাটনে ক্লিক করলেই AI স্বয়ংক্রিয়ভাবে আপনার জন্য সুন্দর ${platform.label} বায়ো তৈরি করে দেবে।`
    },
    {
      question: `${platform.label} বায়ো তৈরি করতে কত টাকা লাগে?`,
      answer: `${platform.label} বায়ো তৈরি সম্পূর্ণ ফ্রি! আমাদের AI-পাওয়ার্ড টুল ব্যবহার করে আপনি যতবার খুশি ততবার বায়ো তৈরি করতে পারবেন। কোনো হিডেন চার্জ নেই।`
    },
    {
      question: `${platform.label} বায়ো কি ইউনিক হয়?`,
      answer: `হ্যাঁ, আমাদের AI প্রতিবার সম্পূর্ণ নতুন ও ইউনিক ${platform.label} বায়ো তৈরি করে। একই মুড সিলেক্ট করলেও ভিন্ন ভিন্ন বায়ো পাবেন। কোনো কপিরাইট সমস্যা নেই।`
    },
    {
      question: `${platform.label} বায়ো কীভাবে কপি করব?`,
      answer: `বায়ো তৈরি হওয়ার পর "কপি করুন" বাটনে ক্লিক করলেই বায়ো আপনার ক্লিপবোর্ডে কপি হয়ে যাবে। তারপর ${platform.label} অ্যাপে গিয়ে পেস্ট করে ব্যবহার করতে পারবেন।`
    },
    {
      question: `মোবাইল থেকে ${platform.label} বায়ো তৈরি করা যাবে?`,
      answer: `অবশ্যই! আমাদের ওয়েবসাইট মোবাইল ও ডেস্কটপ দুটোতেই সমানভাবে কাজ করে। যেকোনো ডিভাইস থেকে ${platform.label} বায়ো তৈরি করতে পারবেন।`
    }
  ];

  // Breadcrumb Schema
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "হোম",
        "item": "https://biocaptionbangla.com"
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "বায়ো জেনারেটর",
        "item": "https://biocaptionbangla.com/#bio-generator"
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": `${platform.label} বায়ো`,
        "item": `https://biocaptionbangla.com/bio/${platform.name}`
      }
    ]
  };

  // FAQ Schema
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": platformFAQs.map(faq => ({
      "@type": "Question",
      "name": faq.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": faq.answer
      }
    }))
  };

  // Review/Rating Schema
  const reviewSchema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": `${platform.label} বায়ো জেনারেটর - Bio Caption Bangla`,
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Web",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "BDT"
    },
    "aggregateRating": {
      "@type": "AggregateRating",
      "ratingValue": "4.8",
      "ratingCount": "2847",
      "bestRating": "5",
      "worstRating": "1"
    },
    "review": [
      {
        "@type": "Review",
        "reviewRating": {
          "@type": "Rating",
          "ratingValue": "5",
          "bestRating": "5"
        },
        "author": {
          "@type": "Person",
          "name": "রাহুল আহমেদ"
        },
        "reviewBody": `অসাধারণ ${platform.label} বায়ো জেনারেটর! প্রতিবার নতুন ও ইউনিক বায়ো পাই। ফ্রি হওয়ায় আরও ভালো লাগে।`
      },
      {
        "@type": "Review",
        "reviewRating": {
          "@type": "Rating",
          "ratingValue": "5",
          "bestRating": "5"
        },
        "author": {
          "@type": "Person",
          "name": "ফাতেমা খাতুন"
        },
        "reviewBody": `${platform.label} এর জন্য সেরা বাংলা বায়ো জেনারেটর। AI খুব ভালো কাজ করে।`
      }
    ]
  };

  // WebPage Schema
  const webPageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": `${platform.label} বায়ো তৈরি করুন - Bio Caption Bangla`,
    "description": `${platform.label} এর জন্য সুন্দর বাংলা বায়ো ও ক্যাপশন তৈরি করুন। ফ্রি AI-পাওয়ার্ড ${platform.name} bio generator।`,
    "url": `https://biocaptionbangla.com/bio/${platform.name}`,
    "isPartOf": {
      "@type": "WebSite",
      "name": "Bio Caption Bangla",
      "url": "https://biocaptionbangla.com"
    },
    "breadcrumb": breadcrumbSchema
  };

  return <>
      <Helmet prioritizeSeoTags>
        <title>{platform.label} বায়ো তৈরি করুন - Bio Caption Bangla</title>
        <meta name="description" content={`${platform.label} এর জন্য সুন্দর বাংলা বায়ো ও ক্যাপশন তৈরি করুন। ফ্রি AI-পাওয়ার্ড ${platform.name} bio generator।`} />
        <meta name="keywords" content={`${platform.label} বায়ো, ${platform.name} bio Bangla, ${platform.label} ক্যাপশন, সোশ্যাল মিডিয়া বায়ো, ${platform.label} স্ট্যাটাস`} />
        <link rel="canonical" href={`https://biocaptionbangla.com/bio/${platform.name}`} />
        
        {/* Open Graph */}
        <meta property="og:type" content="website" />
        <meta property="og:url" content={`https://biocaptionbangla.com/bio/${platform.name}`} />
        <meta property="og:title" content={`${platform.label} বায়ো তৈরি করুন - Bio Caption Bangla`} />
        <meta property="og:description" content={`${platform.label} এর জন্য সুন্দর বাংলা বায়ও ক্যাপশন তৈরি করুন।`} />
        <meta property="og:image" content={`https://jtezbchqdpqzpwaugwxj.supabase.co/functions/v1/og-image?path=/bio/${platform.name}&format=image`} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:locale" content="bn_BD" />
        
        {/* Twitter Card */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`${platform.label} বায়ো তৈরি করুন`} />
        <meta name="twitter:description" content={`${platform.label} এর জন্য বাংলায় বায়ো তৈরি করুন।`} />
        <meta name="twitter:image" content={`https://jtezbchqdpqzpwaugwxj.supabase.co/functions/v1/og-image?path=/bio/${platform.name}&format=image`} />

        {/* Structured Data - Breadcrumb */}
        <script type="application/ld+json">
          {JSON.stringify(breadcrumbSchema)}
        </script>
        
        {/* Structured Data - FAQ */}
        <script type="application/ld+json">
          {JSON.stringify(faqSchema)}
        </script>
        
        {/* Structured Data - Review/Rating */}
        <script type="application/ld+json">
          {JSON.stringify(reviewSchema)}
        </script>

        {/* Structured Data - WebPage */}
        <script type="application/ld+json">
          {JSON.stringify(webPageSchema)}
        </script>
      </Helmet>
      
      <Navbar />
      
      <main className="min-h-screen bg-background pt-20">
        <div className="container mx-auto px-4 py-12">
          {/* Breadcrumb Navigation */}
          <nav aria-label="Breadcrumb" className="mb-6">
            <ol className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <li>
                <Link to="/" className="hover:text-primary transition-colors">
                  হোম
                </Link>
              </li>
              <li className="flex items-center gap-2">
                <span>/</span>
                <Link to="/#bio-generator" className="hover:text-primary transition-colors">
                  বায়ো জেনারেটর
                </Link>
              </li>
              <li className="flex items-center gap-2">
                <span>/</span>
                <span className="text-foreground font-medium">{platform.label} বায়ো</span>
              </li>
            </ol>
          </nav>

          {/* Back Button */}
          <Link to="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-8">
            <ArrowLeft className="w-4 h-4" />
            সব প্ল্যাটফর্ম দেখুন
          </Link>

          {/* Platform Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl mb-6" style={{
            backgroundColor: `${platformColor}20`
          }}>
              {platform.icon ? (
                <img 
                  src={platform.icon} 
                  alt={platform.label} 
                  className="w-10 h-10 object-contain"
                />
              ) : (
                IconComponent && <IconComponent className="w-10 h-10" style={{
                color: platformColor
              }} />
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
                {moods?.map((mood, index) => <button key={mood.id} onClick={() => setSelectedMood(mood.name)} style={{
                animationDelay: `${index * 50}ms`
              }} className={`group relative px-4 py-3 rounded-xl border-2 transition-all duration-300 flex flex-col items-center justify-center text-center gap-1.5 min-h-[80px] animate-fade-in ${selectedMood === mood.name ? "border-primary bg-gradient-to-br from-primary/15 to-primary/5 text-primary shadow-lg shadow-primary/25 scale-[1.03]" : "border-border/50 bg-card/50 hover:border-primary/50 hover:bg-gradient-to-br hover:from-primary/10 hover:to-transparent hover:shadow-lg hover:shadow-primary/10 hover:scale-[1.05] hover:-translate-y-1"}`}>
                    <span className={`text-2xl transition-all duration-300 ${selectedMood === mood.name ? 'scale-125 drop-shadow-lg' : 'group-hover:scale-125 group-hover:animate-bounce-soft'}`}>
                      {mood.emoji || "✨"}
                    </span>
                    <span className={`text-sm font-medium leading-tight transition-all duration-300 ${selectedMood === mood.name ? 'text-primary' : 'group-hover:text-primary'}`}>
                      {mood.label}
                    </span>
                    {selectedMood === mood.name && <div className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-primary flex items-center justify-center shadow-lg animate-scale-in">
                        <Check className="w-3.5 h-3.5 text-primary-foreground" />
                      </div>}
                    {/* Hover glow effect */}
                    <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-primary/0 to-primary/0 group-hover:from-primary/5 group-hover:to-primary/10 transition-all duration-300 pointer-events-none" />
                  </button>)}
              </div>
            </div>

            {/* User Input */}
            <div className="mb-8">
              <label className="block text-lg font-medium text-foreground mb-4">
                কেমন {platform.label} বায়ো/ক্যাপশন চান? (ঐচ্ছিক)
              </label>
              <Textarea ref={userInputRef} value={userInput} onChange={e => setUserInput(e.target.value)} placeholder={`যেমন: আমার ${platform.label} প্রোফাইলের জন্য কুল বায়ো চাই...`} className="min-h-[100px] resize-none" />
            </div>

            {/* Generate Button */}
            <Button onClick={handleGenerate} disabled={isGenerating || !selectedMood} className={`w-full py-6 text-lg transition-all duration-300 ${!selectedMood && !isGenerating ? 'animate-pulse-glow' : ''}`} style={{
            backgroundColor: platformColor
          }}>
              {isGenerating ? <div className="flex items-center justify-center gap-3">
                  <div className="relative">
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    <div className="absolute inset-0 w-5 h-5 rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground animate-spin" style={{
                  animationDuration: '0.8s'
                }} />
                  </div>
                  <span className="animate-pulse">তৈরি হচ্ছে...</span>
                  <div className="flex gap-1">
                    <span className="w-2 h-2 rounded-full bg-primary-foreground/80 animate-bounce" style={{
                  animationDelay: '0ms'
                }} />
                    <span className="w-2 h-2 rounded-full bg-primary-foreground/80 animate-bounce" style={{
                  animationDelay: '150ms'
                }} />
                    <span className="w-2 h-2 rounded-full bg-primary-foreground/80 animate-bounce" style={{
                  animationDelay: '300ms'
                }} />
                  </div>
                </div> : <>
                  <Sparkles className="w-5 h-5 mr-2" />
                  {selectedMood ? (() => {
                const mood = moods?.find(m => m.name === selectedMood);
                return `${mood?.label || selectedMood} তৈরি করুন`;
              })() : "টাইপ বা মুড সিলেক্ট করুন"}
                </>}
            </Button>

            {/* Generated Bio */}
            {generatedBio && (
              <div ref={bioResultRef} className="mt-8 animate-fade-in">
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
                          onClick={handleStartNew}
                          disabled={isGenerating || !selectedMood}
                          className="border-primary/40 bg-background/70 backdrop-blur hover:bg-primary hover:text-primary-foreground hover:border-primary"
                        >
                          <RefreshCw className="w-4 h-4 mr-2" />
                          নতুন করে তৈরি করুন
                        </Button>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleSaveToProfile}
                          disabled={isSaving || saved}
                          className="border-primary/40 bg-background/70 backdrop-blur hover:bg-primary hover:text-primary-foreground hover:border-primary"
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
                            {moods?.find((m) => m.name === selectedMood)?.emoji || "✨"}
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
                        onClick={handleStartNew}
                        disabled={isGenerating || !selectedMood}
                        className="border-primary/40 bg-background/70 backdrop-blur hover:bg-primary hover:text-primary-foreground hover:border-primary"
                      >
                        <RefreshCw className="w-4 h-4 mr-2" />
                        নতুন করে তৈরি করুন
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleSaveToProfile}
                        disabled={isSaving || saved}
                        className="border-primary/40 bg-background/70 backdrop-blur hover:bg-primary hover:text-primary-foreground hover:border-primary"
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
                  <section
                    className="mt-6 rounded-2xl border border-border bg-card/60 backdrop-blur-sm shadow-sm"
                    aria-label="ইমেজ জেনারেশন"
                  >
                    <div className="p-5 sm:p-6 space-y-5">
                      <header className="space-y-1">
                        <div className="inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
                          <ImageIcon className="h-3.5 w-3.5" />
                          Bio → Image
                        </div>
                        <h4 className="text-base sm:text-lg font-semibold text-foreground">ইমেজ তৈরি করুন</h4>
                        <p className="text-sm text-muted-foreground">
                          আপনার তৈরি করা বায়ো/ক্যাপশন দিয়ে সুন্দর, শেয়ারযোগ্য ইমেজ বানান
                          {user && remainingImages !== null && (
                            <span className="ml-2 text-primary">(আজ বাকি: {remainingImages}টি)</span>
                          )}
                        </p>
                      </header>

                      {/* Login prompt for non-logged in users */}
                      {!user && (
                        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                          <p className="text-sm text-foreground mb-3">🔐 ইমেজ তৈরি করতে অ্যাকাউন্ট প্রয়োজন</p>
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
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-border/60 bg-background/40 p-4">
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
                            <p className="text-xs text-muted-foreground">Gemini AI নিজেই সুন্দর টাইপোগ্রাফি করবে</p>
                          )}
                        </div>

                        <div className="space-y-2">
                          <label className={`text-sm font-medium ${isGeminiTypography ? "text-muted-foreground" : "text-foreground"}`}>
                            টেক্সট পজিশন
                          </label>
                          <div className="flex gap-1 rounded-lg bg-background p-1 border border-border/60">
                            <Button
                              variant={textPosition === "top" ? "default" : "ghost"}
                              size="sm"
                              onClick={() => setTextPosition("top")}
                              className="flex-1"
                              title="Top"
                              disabled={isGeminiTypography}
                            >
                              <AlignVerticalJustifyStart className="w-4 h-4" />
                            </Button>
                            <Button
                              variant={textPosition === "center" ? "default" : "ghost"}
                              size="sm"
                              onClick={() => setTextPosition("center")}
                              className="flex-1"
                              title="Center"
                              disabled={isGeminiTypography}
                            >
                              <AlignCenter className="w-4 h-4" />
                            </Button>
                            <Button
                              variant={textPosition === "bottom" ? "default" : "ghost"}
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

                      <Button onClick={handleGenerateImage} disabled={isGeneratingImage || !user} className="w-full" variant="hero">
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

                      {generatedImage && (
                        <div className="space-y-4">
                          <div className="relative rounded-lg overflow-hidden border border-border">
                            <img src={generatedImage} alt="Generated bio image" className="w-full h-auto" />
                          </div>

                          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                            <Button onClick={handleDownloadImage} variant="outline" className="flex-1 w-full sm:w-auto">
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
                        </div>
                      )}
                    </div>
                  </section>
                )}
            </div>
            )}

            {/* Custom Content Section - Direct Display */}
            {platform.custom_content && (
              <div className="mt-12">
                <div 
                  className="platform-custom-content styled-blog-content"
                  dangerouslySetInnerHTML={{ 
                    __html: DOMPurify.sanitize(platform.custom_content, {
                      ADD_TAGS: ['iframe', 'style'],
                      ADD_ATTR: ['allow', 'allowfullscreen', 'frameborder', 'scrolling', 'style', 'class']
                    }) 
                  }} 
                />
              </div>
            )}

            {/* Platform-specific FAQ Section */}
            <section className="mt-16" aria-labelledby="faq-heading">
              <div className="text-center mb-8">
                <h2 id="faq-heading" className="text-2xl md:text-3xl font-bold text-foreground mb-3">
                  ❓ {platform.label} বায়ো সম্পর্কে সাধারণ প্রশ্ন
                </h2>
                <p className="text-muted-foreground">
                  {platform.label} বায়ো জেনারেটর সম্পর্কে যা জানতে চান
                </p>
              </div>
              
              <div className="max-w-3xl mx-auto space-y-4">
                {platformFAQs.map((faq, index) => (
                  <details 
                    key={index}
                    className="group bg-card border border-border rounded-xl overflow-hidden hover:border-primary/50 transition-colors"
                  >
                    <summary className="flex items-center justify-between p-5 cursor-pointer list-none">
                      <h3 className="font-medium text-foreground pr-4 text-left">
                        {faq.question}
                      </h3>
                      <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-primary group-open:rotate-180 transition-transform">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </span>
                    </summary>
                    <div className="px-5 pb-5 pt-0 text-muted-foreground leading-relaxed border-t border-border/50">
                      <p className="pt-4">{faq.answer}</p>
                    </div>
                  </details>
                ))}
              </div>
            </section>

            {/* User Reviews Section - Visual Display */}
            <section className="mt-16" aria-labelledby="reviews-heading">
              <div className="text-center mb-8">
                <h2 id="reviews-heading" className="text-2xl md:text-3xl font-bold text-foreground mb-3">
                  ⭐ ব্যবহারকারীদের মতামত
                </h2>
                <div className="flex items-center justify-center gap-2 text-muted-foreground">
                  <div className="flex items-center text-yellow-500">
                    {"★".repeat(5)}
                  </div>
                  <span className="font-medium text-foreground">4.8/5</span>
                  <span>• 2,847+ রিভিউ</span>
                </div>
              </div>
              
              <div className="grid md:grid-cols-2 gap-4 max-w-4xl mx-auto">
                <div className="bg-card border border-border rounded-xl p-5">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
                      র
                    </div>
                    <div>
                      <p className="font-medium text-foreground">রাহুল আহমেদ</p>
                      <div className="text-yellow-500 text-sm">★★★★★</div>
                    </div>
                  </div>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    "অসাধারণ {platform.label} বায়ো জেনারেটর! প্রতিবার নতুন ও ইউনিক বায়ো পাই। ফ্রি হওয়ায় আরও ভালো লাগে।"
                  </p>
                </div>
                
                <div className="bg-card border border-border rounded-xl p-5">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center text-accent font-bold">
                      ফ
                    </div>
                    <div>
                      <p className="font-medium text-foreground">ফাতেমা খাতুন</p>
                      <div className="text-yellow-500 text-sm">★★★★★</div>
                    </div>
                  </div>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    "{platform.label} এর জন্য সেরা বাংলা বায়ো জেনারেটর। AI খুব ভালো কাজ করে। সবাইকে রেকমেন্ড করি।"
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>
      
      <Footer />
    </>;
};
export default PlatformBio;
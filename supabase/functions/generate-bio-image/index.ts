import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { encode, decode } from "https://deno.land/std@0.168.0/encoding/base64.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface AISettings {
  provider: "gemini" | "openai" | "openrouter";
  geminiApiKey: string;
  openaiApiKey: string;
  openrouterApiKey: string;
  geminiModel: string;
  openaiModel: string;
  openrouterModel: string;
  isEnabled: boolean;
}

interface ProviderResult {
  success: boolean;
  imageUrl?: string;
  error?: string;
  provider: string;
}

interface FallbackTemplate {
  id: string;
  platform: string;
  mood: string;
  background_image_url: string;
}

// Helper function to fetch and convert image to base64
async function fetchImageAsBase64(imageUrl: string): Promise<string | null> {
  try {
    console.log("Fetching background image:", imageUrl);
    const response = await fetch(imageUrl);
    if (!response.ok) {
      console.error("Failed to fetch image:", response.status);
      return null;
    }
    const arrayBuffer = await response.arrayBuffer();
    const base64 = encode(arrayBuffer);
    const contentType = response.headers.get("content-type") || "image/jpeg";
    return `data:${contentType};base64,${base64}`;
  } catch (err) {
    console.error("Error fetching image:", err);
    return null;
  }
}

// Generate random color gradient
function getRandomColorGradient(): { color1: string; color2: string } {
  const gradients = [
    { color1: "#667eea", color2: "#764ba2" },
    { color1: "#f093fb", color2: "#f5576c" },
    { color1: "#4facfe", color2: "#00f2fe" },
    { color1: "#43e97b", color2: "#38f9d7" },
    { color1: "#fa709a", color2: "#fee140" },
    { color1: "#a18cd1", color2: "#fbc2eb" },
    { color1: "#ff9a9e", color2: "#fecfef" },
    { color1: "#a1c4fd", color2: "#c2e9fb" },
    { color1: "#d299c2", color2: "#fef9d7" },
    { color1: "#89f7fe", color2: "#66a6ff" },
    { color1: "#cd9cf2", color2: "#f6f3ff" },
    { color1: "#e0c3fc", color2: "#8ec5fc" },
    { color1: "#f5f7fa", color2: "#c3cfe2" },
    { color1: "#667eea", color2: "#f093fb" },
    { color1: "#ff758c", color2: "#ff7eb3" },
  ];
  return gradients[Math.floor(Math.random() * gradients.length)];
}

// Helper function to generate image with text overlay using Canvas-like SVG
async function generateFallbackImage(template: FallbackTemplate, bioText: string): Promise<string> {
  const width = 1080;
  const height = 1080;
  
  // Default styling values (since we removed them from template)
  const textColor = "#FFFFFF";
  const textShadow = "2px 2px 4px rgba(0,0,0,0.5)";
  const fontFamily = "'Noto Sans Bengali', 'Hind Siliguri', Arial, sans-serif";
  const fontSize = "36px";
  const textPosition: string = "center";
  const overlayColor = "rgba(0,0,0,0.3)";
  
  // Escape special characters for SVG
  const escapeXml = (text: string) => {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  };

  // Try to fetch and embed the background image as base64
  let backgroundImageData = await fetchImageAsBase64(template.background_image_url);
  
  // If fetch fails, create a gradient background as fallback
  let backgroundElement: string;
  if (backgroundImageData) {
    console.log("Successfully embedded background image as base64");
    backgroundElement = `<image href="${backgroundImageData}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid slice"/>`;
  } else {
    console.log("Using gradient fallback for background");
    const gradient = getRandomColorGradient();
    backgroundElement = `
      <defs>
        <linearGradient id="bgGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:${gradient.color1};stop-opacity:1" />
          <stop offset="100%" style="stop-color:${gradient.color2};stop-opacity:1" />
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#bgGradient)"/>`;
  }

  // Calculate text position
  let textY = height / 2;
  let textAnchor = 'middle';
  let textX = width / 2;
  
  switch (textPosition) {
    case 'top':
      textY = 150;
      break;
    case 'bottom':
      textY = height - 150;
      break;
    case 'left':
      textX = 100;
      textAnchor = 'start';
      break;
    case 'right':
      textX = width - 100;
      textAnchor = 'end';
      break;
  }

  // Word wrap the text (approximate)
  const maxCharsPerLine = 25;
  const words = bioText.split(' ');
  const lines: string[] = [];
  let currentLine = '';
  
  for (const word of words) {
    if ((currentLine + ' ' + word).length > maxCharsPerLine) {
      if (currentLine) lines.push(currentLine.trim());
      currentLine = word;
    } else {
      currentLine += ' ' + word;
    }
  }
  if (currentLine.trim()) lines.push(currentLine.trim());

  const lineHeight = parseInt(fontSize) * 1.4;
  const startY = textY - ((lines.length - 1) * lineHeight) / 2;

  const textElements = lines.map((line, i) => 
    `<text x="${textX}" y="${startY + i * lineHeight}" 
      font-family="${fontFamily}" 
      font-size="${fontSize}" 
      fill="${textColor}" 
      text-anchor="${textAnchor}"
      style="filter: drop-shadow(${textShadow});">
      ${escapeXml(line)}
    </text>`
  ).join('\n');

  // Create SVG with embedded image
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <defs>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;700&amp;family=Hind+Siliguri:wght@400;700&amp;display=swap');
        </style>
      </defs>
      ${backgroundElement}
      <rect width="${width}" height="${height}" fill="${overlayColor}"/>
      ${textElements}
      <text x="20" y="${height - 20}" font-family="Arial, sans-serif" font-size="14" fill="rgba(255,255,255,0.7)">
        biocaptionbangla.com
      </text>
    </svg>
  `;

  // Return as data URL
  const base64Svg = btoa(unescape(encodeURIComponent(svg)));
  return `data:image/svg+xml;base64,${base64Svg}`;
}

// Generate image with random color (no template)
async function generateRandomColorImage(bioText: string): Promise<string> {
  const width = 1080;
  const height = 1080;
  
  const escapeXml = (text: string) => {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  };

  const gradient = getRandomColorGradient();
  console.log("Using random color gradient:", gradient);

  // Word wrap the text
  const maxCharsPerLine = 25;
  const words = bioText.split(' ');
  const lines: string[] = [];
  let currentLine = '';
  
  for (const word of words) {
    if ((currentLine + ' ' + word).length > maxCharsPerLine) {
      if (currentLine) lines.push(currentLine.trim());
      currentLine = word;
    } else {
      currentLine += ' ' + word;
    }
  }
  if (currentLine.trim()) lines.push(currentLine.trim());

  const lineHeight = 50;
  const textY = height / 2;
  const startY = textY - ((lines.length - 1) * lineHeight) / 2;

  const textElements = lines.map((line, i) => 
    `<text x="${width / 2}" y="${startY + i * lineHeight}" 
      font-family="'Noto Sans Bengali', 'Hind Siliguri', Arial, sans-serif" 
      font-size="36px" 
      fill="#FFFFFF" 
      text-anchor="middle"
      style="filter: drop-shadow(2px 2px 4px rgba(0,0,0,0.5));">
      ${escapeXml(line)}
    </text>`
  ).join('\n');

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <defs>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;700&amp;family=Hind+Siliguri:wght@400;700&amp;display=swap');
        </style>
        <linearGradient id="bgGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:${gradient.color1};stop-opacity:1" />
          <stop offset="100%" style="stop-color:${gradient.color2};stop-opacity:1" />
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#bgGradient)"/>
      <rect width="${width}" height="${height}" fill="rgba(0,0,0,0.2)"/>
      
      ${textElements}
      <text x="20" y="${height - 20}" font-family="Arial, sans-serif" font-size="14" fill="rgba(255,255,255,0.7)">
        biocaptionbangla.com
      </text>
    </svg>
  `;

  const base64Svg = btoa(unescape(encodeURIComponent(svg)));
  return `data:image/svg+xml;base64,${base64Svg}`;
}

// Main function to generate fallback image with options
async function generateFallbackImageWithOptions(
  template: FallbackTemplate | null,
  bioText: string,
  useRandomColor: boolean
): Promise<string> {
  if (useRandomColor || !template) {
    return await generateRandomColorImage(bioText);
  }
  return await generateFallbackImage(template, bioText);
}

// Helper function to upload base64 image to storage
async function uploadImageToStorage(
  supabase: any,
  userId: string,
  base64Data: string
): Promise<string | null> {
  try {
    // Extract the actual base64 content
    const matches = base64Data.match(/^data:image\/(\w+);base64,(.+)$/);
    if (!matches) {
      console.error("Invalid base64 image format");
      return null;
    }
    
    const imageType = matches[1];
    const base64Content = matches[2];
    
    // Decode base64 to binary
    const binaryData = decode(base64Content);
    
    // Generate unique filename
    const fileName = `${userId}/${Date.now()}-${Math.random().toString(36).substring(7)}.${imageType}`;
    
    // Upload to storage
    const { data, error } = await supabase.storage
      .from("bio-images")
      .upload(fileName, binaryData, {
        contentType: `image/${imageType}`,
        upsert: false
      });
    
    if (error) {
      console.error("Storage upload error:", error);
      return null;
    }
    
    // Get public URL
    const { data: urlData } = supabase.storage
      .from("bio-images")
      .getPublicUrl(fileName);
    
    console.log("Image uploaded successfully:", urlData.publicUrl);
    return urlData.publicUrl;
  } catch (err) {
    console.error("Error uploading image:", err);
    return null;
  }
}

// Helper function to try Lovable AI Gateway for image
async function tryLovableGatewayImage(prompt: string): Promise<ProviderResult> {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  if (!LOVABLE_API_KEY) {
    return { success: false, error: "No Lovable API key", provider: "lovable" };
  }

  console.log("Trying Lovable AI Gateway for image...");
  try {
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-image-preview",
        messages: [{ role: "user", content: prompt }],
        modalities: ["image", "text"]
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Lovable Gateway image error:", response.status, errorText);
      return { success: false, error: `Lovable: ${response.status}`, provider: "lovable" };
    }

    const data = await response.json();
    const imageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
    if (imageUrl) {
      console.log("Lovable Gateway image success!");
      return { success: true, imageUrl, provider: "lovable" };
    }
    return { success: false, error: "No image in response", provider: "lovable" };
  } catch (err) {
    console.error("Lovable Gateway image exception:", err);
    return { success: false, error: String(err), provider: "lovable" };
  }
}

// Helper function to try Gemini for image
async function tryGeminiImage(prompt: string, apiKey: string): Promise<ProviderResult> {
  if (!apiKey) {
    return { success: false, error: "No Gemini API key", provider: "gemini" };
  }

  console.log("Trying Gemini for image...");
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp-image-generation:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseModalities: ["TEXT", "IMAGE"] }
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Gemini image error:", response.status, errorText);
      return { success: false, error: `Gemini: ${response.status}`, provider: "gemini" };
    }

    const data = await response.json();
    const parts = data.candidates?.[0]?.content?.parts || [];
    for (const part of parts) {
      if (part.inlineData?.mimeType?.startsWith("image/")) {
        const b64 = part.inlineData.data;
        const mimeType = part.inlineData.mimeType;
        console.log("Gemini image success!");
        return { success: true, imageUrl: `data:${mimeType};base64,${b64}`, provider: "gemini" };
      }
    }
    return { success: false, error: "No image in response", provider: "gemini" };
  } catch (err) {
    console.error("Gemini image exception:", err);
    return { success: false, error: String(err), provider: "gemini" };
  }
}

// Helper function to try OpenAI DALL-E
async function tryOpenAIImage(prompt: string, apiKey: string, quality: string): Promise<ProviderResult> {
  if (!apiKey) {
    return { success: false, error: "No OpenAI API key", provider: "openai" };
  }

  console.log("Trying OpenAI DALL-E...");
  try {
    const response = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "dall-e-3",
        prompt: prompt,
        n: 1,
        size: "1024x1024",
        quality: quality === "high" ? "hd" : "standard",
        response_format: "b64_json",
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenAI DALL-E error:", response.status, errorText);
      return { success: false, error: `OpenAI: ${response.status}`, provider: "openai" };
    }

    const data = await response.json();
    const b64Image = data.data?.[0]?.b64_json;
    if (b64Image) {
      const imageUrl = `data:image/png;base64,${b64Image}`;
      console.log("OpenAI DALL-E success!");
      return { success: true, imageUrl, provider: "openai" };
    }
    return { success: false, error: "No image in response", provider: "openai" };
  } catch (err) {
    console.error("OpenAI DALL-E exception:", err);
    return { success: false, error: String(err), provider: "openai" };
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "অনুগ্রহ করে লগইন করুন" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: "অনুগ্রহ করে লগইন করুন" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { bioText, platform, mood, useGeminiTypography } = await req.json();

    if (!bioText) {
      return new Response(
        JSON.stringify({ error: "বায়ো টেক্সট প্রয়োজন" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Convert label to name if necessary by looking up in database
    let platformName = platform;
    let moodName = mood;
    
    // Check if platform is a label (Bengali) and convert to name
    if (platform) {
      const { data: platformData } = await supabase
        .from("platforms")
        .select("name")
        .or(`name.eq.${platform},label.eq.${platform}`)
        .limit(1)
        .maybeSingle();
      if (platformData) {
        platformName = platformData.name;
      }
    }
    
    // Check if mood is a label (Bengali) and convert to name
    if (mood) {
      const { data: moodData } = await supabase
        .from("moods")
        .select("name")
        .or(`name.eq.${mood},label.eq.${mood}`)
        .limit(1)
        .maybeSingle();
      if (moodData) {
        moodName = moodData.name;
      }
    }
    
    console.log(`Resolved: platform="${platform}" -> "${platformName}", mood="${mood}" -> "${moodName}"`);

    const { data: settingsData } = await supabase
      .from("app_settings")
      .select("key, value")
      .in("key", [
        "image_generation_enabled",
        "daily_image_limit",
        "image_quality",
        "image_style",
        "ai_provider_settings",
      ]);

    const settings: Record<string, any> = {};
    settingsData?.forEach((item) => {
      settings[item.key] = item.value;
    });

    const aiSettings: AISettings = settings.ai_provider_settings || {
      provider: "openrouter",
      geminiApiKey: "",
      openaiApiKey: "",
      openrouterApiKey: "",
      geminiModel: "gemini-2.0-flash",
      openaiModel: "gpt-4o-mini",
      openrouterModel: "google/gemini-2.0-flash-exp:free",
      isEnabled: true,
    };

    // If AI is disabled, use fallback templates
    if (!aiSettings.isEnabled) {
      console.log("AI is disabled - trying fallback image templates...");
      
      // Use resolved names (not labels)
      const moodQuery = moodName || "professional";
      const platformQuery = platformName || "facebook";
      
      console.log(`Looking for templates: platform="${platformQuery}", mood="${moodQuery}"`);
      
      // Get ALL templates matching platform AND mood
      const { data: matchingTemplates } = await supabase
        .from("fallback_image_templates")
        .select("*")
        .eq("platform", platformQuery)
        .eq("mood", moodQuery)
        .eq("is_active", true);
      
      let selectedTemplate: FallbackTemplate | null = null;
      let useRandomColor = false;
      
      if (matchingTemplates && matchingTemplates.length > 0) {
        // Pick a random template from matching ones
        const randomIndex = Math.floor(Math.random() * matchingTemplates.length);
        selectedTemplate = matchingTemplates[randomIndex] as FallbackTemplate;
        console.log(`Found ${matchingTemplates.length} templates for ${platformQuery}/${moodQuery}, selected index ${randomIndex}`);
      } else {
        console.log(`No templates found for ${platformQuery}/${moodQuery} - will use random color`);
        useRandomColor = true;
      }
      
      // Generate image with template or random color
      const fallbackImageUrl = await generateFallbackImageWithOptions(
        selectedTemplate,
        bioText,
        useRandomColor
      );
      
      // Upload to storage and get public URL
      const storedUrl = await uploadImageToStorage(supabase, user.id, fallbackImageUrl);
      
      // Log generation with proper URL
      await supabase.from("image_generations").insert({
        user_id: user.id,
        bio_text: bioText,
        platform: platform || null,
        image_url: storedUrl || null,
      });
      
      return new Response(
        JSON.stringify({ 
          imageUrl: storedUrl || fallbackImageUrl,
          message: selectedTemplate 
            ? "ফলব্যাক টেমপ্লেট ব্যবহার করে ইমেজ তৈরি হয়েছে"
            : "র‍্যান্ডম কালার ব্যবহার করে ইমেজ তৈরি হয়েছে",
          provider: "fallback",
          usedFallback: true,
          usedRandomColor: useRandomColor,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const isEnabled = settings.image_generation_enabled === true || settings.image_generation_enabled === "true";
    if (!isEnabled) {
      return new Response(
        JSON.stringify({ error: "ইমেজ তৈরির অপশন বর্তমানে বন্ধ আছে" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const imageQuality = String(settings.image_quality || "standard").replace(/"/g, "");
    const imageStyle = String(settings.image_style || "modern").replace(/"/g, "");

    console.log(`Image generation: quality=${imageQuality}, style=${imageStyle}`);

    const { data: profile } = await supabase
      .from("profiles")
      .select("can_generate_images, custom_image_limit")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profile && profile.can_generate_images === false) {
      return new Response(
        JSON.stringify({ error: "আপনার ইমেজ তৈরির অনুমতি নেই। অ্যাডমিনের সাথে যোগাযোগ করুন।" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const globalLimit = parseInt(settings.daily_image_limit || "10", 10);
    const dailyLimit = profile?.custom_image_limit ?? globalLimit;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const { count } = await supabase
      .from("image_generations")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("created_at", today.toISOString());

    if ((count || 0) >= dailyLimit) {
      return new Response(
        JSON.stringify({ 
          error: `আজকের দৈনিক লিমিট (${dailyLimit}টি) শেষ হয়ে গেছে। আগামীকাল আবার চেষ্টা করুন।` 
        }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const styleDescriptions: Record<string, string> = {
      modern: "sleek, contemporary, clean lines with subtle gradients",
      minimal: "minimalist, lots of white space, simple and clean",
      vibrant: "colorful, energetic, bold colors with dynamic elements",
      elegant: "sophisticated, luxurious, refined with gold accents",
      professional: "corporate, polished, business-appropriate",
      creative: "artistic, unique, unconventional with creative elements",
    };

    const qualityDescriptions: Record<string, string> = {
      standard: "good quality with balanced details",
      high: "ultra high resolution, extremely detailed, professional photography quality",
    };

    const styleDesc = styleDescriptions[imageStyle] || styleDescriptions.modern;
    const qualityDesc = qualityDescriptions[imageQuality] || qualityDescriptions.standard;

    let imagePrompt: string;
    
    if (useGeminiTypography) {
      imagePrompt = `Create a stunning, ${qualityDesc} square (1:1) social media image for ${platform || "social media"}.

THE IMAGE MUST INCLUDE THIS BENGALI TEXT with beautiful, professional typography:
"${bioText}"

IMPORTANT TYPOGRAPHY REQUIREMENTS:
- The Bengali text MUST be clearly readable and prominently displayed
- Use creative, artistic typography that matches the mood: ${mood || "professional"}
- The text should be integrated beautifully with the design
- Use elegant fonts, creative text layouts, shadows, gradients on text
- Make the typography the HERO of the design
- Add a small watermark "biocaptionbangla.com" in the bottom left corner

STYLE: ${styleDesc}
- Modern, premium, Instagram-worthy aesthetic
- Elegant gradients and subtle decorative elements (bokeh, soft shapes, light flares)
- The text should be the main focus with a complementary background

${imageQuality === "high" ? "Ultra high resolution. Photorealistic quality with fine details." : ""}`;
    } else {
      imagePrompt = `Create a stunning, ${qualityDesc} square (1:1) social media BACKGROUND image for ${platform || "social media"}.

IMPORTANT:
- Do NOT include any text, letters, numbers, or watermark in the image.
- Do NOT include any UI elements.

STYLE: ${styleDesc}
- Modern, premium, Instagram-worthy aesthetic.
- Elegant gradients and subtle decorative elements (bokeh, soft shapes, light flares).
- Mood: ${mood || "professional"}.
- Keep the center area slightly calmer/cleaner to allow text overlay later.

${imageQuality === "high" ? "Ultra high resolution. Photorealistic quality with fine details." : ""}

Return only the background artwork.`;
    }

    // Fallback chain: Lovable Gateway → Gemini → OpenAI
    const errors: string[] = [];
    let result: ProviderResult;

    // 1. Try Lovable Gateway first
    result = await tryLovableGatewayImage(imagePrompt);
    if (result.success && result.imageUrl) {
      // Upload to storage instead of saving base64 to DB
      const storedUrl = await uploadImageToStorage(supabase, user.id, result.imageUrl);
      
      await supabase.from("image_generations").insert({
        user_id: user.id,
        bio_text: bioText,
        platform: platform || null,
        image_url: storedUrl || null,
      });

      return new Response(
        JSON.stringify({ 
          imageUrl: storedUrl || result.imageUrl,
          message: "ইমেজ সফলভাবে তৈরি হয়েছে",
          remainingToday: dailyLimit - (count || 0) - 1,
          provider: result.provider,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    if (result.error) errors.push(result.error);

    // 2. Try Gemini
    result = await tryGeminiImage(imagePrompt, aiSettings.geminiApiKey);
    if (result.success && result.imageUrl) {
      // Upload to storage instead of saving base64 to DB
      const storedUrl = await uploadImageToStorage(supabase, user.id, result.imageUrl);
      
      await supabase.from("image_generations").insert({
        user_id: user.id,
        bio_text: bioText,
        platform: platform || null,
        image_url: storedUrl || null,
      });

      return new Response(
        JSON.stringify({ 
          imageUrl: storedUrl || result.imageUrl,
          message: "ইমেজ সফলভাবে তৈরি হয়েছে",
          remainingToday: dailyLimit - (count || 0) - 1,
          provider: result.provider,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    if (result.error) errors.push(result.error);

    // 3. Try OpenAI DALL-E
    result = await tryOpenAIImage(imagePrompt, aiSettings.openaiApiKey, imageQuality);
    if (result.success && result.imageUrl) {
      // Upload to storage instead of saving base64 to DB
      const storedUrl = await uploadImageToStorage(supabase, user.id, result.imageUrl);
      
      await supabase.from("image_generations").insert({
        user_id: user.id,
        bio_text: bioText,
        platform: platform || null,
        image_url: storedUrl || null,
      });

      return new Response(
        JSON.stringify({ 
          imageUrl: storedUrl || result.imageUrl,
          message: "ইমেজ সফলভাবে তৈরি হয়েছে",
          remainingToday: dailyLimit - (count || 0) - 1,
          provider: result.provider,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    if (result.error) errors.push(result.error);

    // All image providers failed (return 200 so client can show message without throwing)
    console.error("All image providers failed:", errors);
    return new Response(
      JSON.stringify({
        error: "সব AI সার্ভিস এই মুহূর্তে ব্যস্ত। কিছুক্ষণ পর আবার চেষ্টা করুন।",
        retryAfterSeconds: 30,
        details: errors.join(", "),
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error in generate-bio-image:", error);
    // Return 200 with error payload so client can show toast gracefully
    return new Response(
      JSON.stringify({
        error: "ইমেজ তৈরিতে সমস্যা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।",
        retryAfterSeconds: 30,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

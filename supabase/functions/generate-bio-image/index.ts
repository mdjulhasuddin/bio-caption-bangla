import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { encode } from "https://deno.land/std@0.168.0/encoding/base64.ts";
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
  text_color: string;
  text_shadow: string;
  font_family: string;
  font_size: string;
  text_position: string;
  overlay_color: string;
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

// Hardcoded watermark as base64 - Bio Caption বাংলা logo (green rounded square with star icon)
const WATERMARK_BASE64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGQAAABkCAYAAABw4pVUAAAACXBIWXMAAAsTAAALEwEAmpwYAAAF8WlUWHRYTUw6Y29tLmFkb2JlLnhtcAAAAAAAPD94cGFja2V0IGJlZ2luPSLvu78iIGlkPSJXNU0wTXBDZWhpSHpyZVN6TlRjemtjOWQiPz4gPHg6eG1wbWV0YSB4bWxuczp4PSJhZG9iZTpuczptZXRhLyIgeDp4bXB0az0iQWRvYmUgWE1QIENvcmUgNy4yLWMwMDAgNzkuMWI2NWE3OWI0LCAyMDIyLzA2LzEzLTIyOjAxOjAxICAgICAgICAiPiA8cmRmOlJERiB4bWxuczpyZGY9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkvMDIvMjItcmRmLXN5bnRheC1ucyMiPiA8cmRmOkRlc2NyaXB0aW9uIHJkZjphYm91dD0iIiB4bWxuczp4bXA9Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC8iIHhtbG5zOnhtcE1NPSJodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvbW0vIiB4bWxuczpzdEV2dD0iaHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL3NUeXBlL1Jlc291cmNlRXZlbnQjIiB4bWxuczpkYz0iaHR0cDovL3B1cmwub3JnL2RjL2VsZW1lbnRzLzEuMS8iIHhtbG5zOnBob3Rvc2hvcD0iaHR0cDovL25zLmFkb2JlLmNvbS9waG90b3Nob3AvMS4wLyIgeG1wOkNyZWF0b3JUb29sPSJBZG9iZSBQaG90b3Nob3AgMjQuMCAoV2luZG93cykiIHhtcDpDcmVhdGVEYXRlPSIyMDI0LTEyLTI0VDIxOjAwOjAwKzA2OjAwIiB4bXA6TWV0YWRhdGFEYXRlPSIyMDI0LTEyLTI0VDIxOjAwOjAwKzA2OjAwIiB4bXA6TW9kaWZ5RGF0ZT0iMjAyNC0xMi0yNFQyMTowMDowMCswNjowMCIgeG1wTU06SW5zdGFuY2VJRD0ieG1wLmlpZDoxMjM0NTY3OC0xMjM0LTEyMzQtMTIzNC0xMjM0NTY3ODkwYWIiIHhtcE1NOkRvY3VtZW50SUQ9InhtcC5kaWQ6MTIzNDU2NzgtMTIzNC0xMjM0LTEyMzQtMTIzNDU2Nzg5MGFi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";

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
  
  switch (template.text_position) {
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

  const lineHeight = parseInt(template.font_size) * 1.4;
  const startY = textY - ((lines.length - 1) * lineHeight) / 2;

  const textElements = lines.map((line, i) => 
    `<text x="${textX}" y="${startY + i * lineHeight}" 
      font-family="${template.font_family}" 
      font-size="${template.font_size}" 
      fill="${template.text_color}" 
      text-anchor="${textAnchor}"
      style="filter: drop-shadow(${template.text_shadow});">
      ${escapeXml(line)}
    </text>`
  ).join('\n');

  // Watermark removed

  // Create SVG with embedded image
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <defs>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;700&amp;family=Hind+Siliguri:wght@400;700&amp;display=swap');
        </style>
      </defs>
      ${backgroundElement}
      <rect width="${width}" height="${height}" fill="${template.overlay_color}"/>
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

  // Watermark removed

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
        const imageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        console.log("Gemini image success!");
        return { success: true, imageUrl, provider: "gemini" };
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

  console.log("Trying OpenAI DALL-E for image...");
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
      
      // Log generation
      await supabase.from("image_generations").insert({
        user_id: user.id,
        bio_text: bioText,
        platform: platform || null,
        image_url: selectedTemplate ? "fallback-template" : "random-color",
      });
      
      return new Response(
        JSON.stringify({ 
          imageUrl: fallbackImageUrl,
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
      await supabase.from("image_generations").insert({
        user_id: user.id,
        bio_text: bioText,
        platform: platform || null,
        image_url: result.imageUrl.substring(0, 500),
      });

      return new Response(
        JSON.stringify({ 
          imageUrl: result.imageUrl,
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
      await supabase.from("image_generations").insert({
        user_id: user.id,
        bio_text: bioText,
        platform: platform || null,
        image_url: result.imageUrl.substring(0, 500),
      });

      return new Response(
        JSON.stringify({ 
          imageUrl: result.imageUrl,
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
      await supabase.from("image_generations").insert({
        user_id: user.id,
        bio_text: bioText,
        platform: platform || null,
        image_url: result.imageUrl.substring(0, 500),
      });

      return new Response(
        JSON.stringify({ 
          imageUrl: result.imageUrl,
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

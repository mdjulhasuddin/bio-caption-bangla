import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Platform icons (emoji-based for simplicity and reliability)
const platformIcons: Record<string, string> = {
  facebook: "📘",
  instagram: "📸",
  twitter: "🐦",
  tiktok: "🎵",
  youtube: "🎬",
  linkedin: "💼",
  pinterest: "📌",
  snapchat: "👻",
  whatsapp: "💬",
  telegram: "✈️",
  discord: "🎮",
  reddit: "🤖",
  threads: "🧵",
  default: "✨"
};

// Platform colors
const platformColors: Record<string, { primary: string; secondary: string }> = {
  facebook: { primary: "#1877F2", secondary: "#42A5F5" },
  instagram: { primary: "#E4405F", secondary: "#F77737" },
  twitter: { primary: "#1DA1F2", secondary: "#0D8ECF" },
  tiktok: { primary: "#000000", secondary: "#25F4EE" },
  youtube: { primary: "#FF0000", secondary: "#CC0000" },
  linkedin: { primary: "#0A66C2", secondary: "#0077B5" },
  pinterest: { primary: "#E60023", secondary: "#BD081C" },
  snapchat: { primary: "#FFFC00", secondary: "#FFF200" },
  whatsapp: { primary: "#25D366", secondary: "#128C7E" },
  telegram: { primary: "#0088CC", secondary: "#229ED9" },
  discord: { primary: "#5865F2", secondary: "#7289DA" },
  reddit: { primary: "#FF4500", secondary: "#FF5722" },
  threads: { primary: "#000000", secondary: "#333333" },
  default: { primary: "#8B5CF6", secondary: "#EC4899" }
};

function generatePlatformSVG(platformName: string, platformLabel: string, backgroundImage?: string): string {
  const icon = platformIcons[platformName.toLowerCase()] || platformIcons.default;
  const colors = platformColors[platformName.toLowerCase()] || platformColors.default;
  
  // Background content - either custom image or gradient
  const backgroundContent = backgroundImage 
    ? `
      <!-- Custom Background Image -->
      <image href="${backgroundImage}" x="0" y="0" width="1200" height="630" preserveAspectRatio="xMidYMid slice"/>
      <!-- Dark overlay for text readability -->
      <rect width="1200" height="630" fill="rgba(0,0,0,0.6)"/>
      <!-- Platform color overlay -->
      <rect width="1200" height="630" fill="${colors.primary}" opacity="0.15"/>
    `
    : `
      <!-- Gradient Background -->
      <rect width="1200" height="630" fill="url(#bgGradient)"/>
      <!-- Decorative circles -->
      <circle cx="100" cy="100" r="200" fill="${colors.primary}" opacity="0.1"/>
      <circle cx="1100" cy="530" r="250" fill="${colors.secondary}" opacity="0.1"/>
      <circle cx="600" cy="315" r="400" fill="${colors.primary}" opacity="0.05"/>
    `;
  
  return `
    <svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
      <defs>
        <linearGradient id="bgGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#0f0f23;stop-opacity:1" />
          <stop offset="50%" style="stop-color:#1a1a2e;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#16213e;stop-opacity:1" />
        </linearGradient>
        <linearGradient id="accentGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" style="stop-color:${colors.primary};stop-opacity:1" />
          <stop offset="100%" style="stop-color:${colors.secondary};stop-opacity:1" />
        </linearGradient>
        <linearGradient id="textGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" style="stop-color:#fbbf24;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#f59e0b;stop-opacity:1" />
        </linearGradient>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="20" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
        <filter id="shadow">
          <feDropShadow dx="0" dy="4" stdDeviation="8" flood-color="#000000" flood-opacity="0.7"/>
        </filter>
        <filter id="textShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="4" flood-color="#000000" flood-opacity="0.8"/>
        </filter>
      </defs>
      
      ${backgroundContent}
      
      <!-- Accent line at top -->
      <rect x="0" y="0" width="1200" height="6" fill="url(#accentGradient)"/>
      
      <!-- Platform icon circle -->
      <circle cx="600" cy="200" r="80" fill="url(#accentGradient)" filter="url(#glow)" opacity="0.95"/>
      <text x="600" y="220" font-size="60" text-anchor="middle" fill="white">${icon}</text>
      
      <!-- Platform name -->
      <text x="600" y="340" font-family="Arial, sans-serif" font-size="72" font-weight="bold" text-anchor="middle" fill="white" filter="url(#shadow)">${platformLabel}</text>
      
      <!-- Subtitle -->
      <text x="600" y="400" font-family="Arial, sans-serif" font-size="32" text-anchor="middle" fill="${backgroundImage ? '#e5e7eb' : '#9ca3af'}" filter="url(#textShadow)">বায়ো জেনারেটর</text>
      
      <!-- Description -->
      <text x="600" y="470" font-family="Arial, sans-serif" font-size="24" text-anchor="middle" fill="${backgroundImage ? '#d1d5db' : '#d1d5db'}" filter="url(#textShadow)">AI দিয়ে তৈরি করুন আকর্ষণীয় বাংলা বায়ো</text>
      
      <!-- Brand footer -->
      <rect x="0" y="530" width="1200" height="100" fill="rgba(0,0,0,0.5)"/>
      <rect x="420" y="550" width="360" height="50" rx="25" fill="url(#textGradient)" opacity="0.95"/>
      <text x="600" y="585" font-family="Arial, sans-serif" font-size="24" font-weight="bold" text-anchor="middle" fill="#1a1a2e">Bio Caption Bangla</text>
      
      <!-- Corner decorations -->
      <path d="M0 0 L0 50 Q0 0 50 0 Z" fill="${colors.primary}" opacity="0.4"/>
      <path d="M1200 0 L1200 50 Q1200 0 1150 0 Z" fill="${colors.secondary}" opacity="0.4"/>
    </svg>
  `;
}

function generateBlogPostSVG(title: string, featuredImage?: string): string {
  // Truncate title if too long - split into multiple lines if needed
  const maxCharsPerLine = 35;
  const words = title.split(' ');
  const lines: string[] = [];
  let currentLine = '';
  
  for (const word of words) {
    if ((currentLine + ' ' + word).trim().length <= maxCharsPerLine) {
      currentLine = (currentLine + ' ' + word).trim();
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
    }
  }
  if (currentLine) lines.push(currentLine);
  
  // Limit to 3 lines
  if (lines.length > 3) {
    lines.length = 3;
    lines[2] = lines[2].substring(0, lines[2].length - 3) + '...';
  }

  // If featured image is provided, use it as background
  const backgroundContent = featuredImage 
    ? `
      <!-- Featured Image Background -->
      <image href="${featuredImage}" x="0" y="0" width="1200" height="630" preserveAspectRatio="xMidYMid slice"/>
      <!-- Dark overlay for text readability -->
      <rect width="1200" height="630" fill="rgba(0,0,0,0.65)"/>
    `
    : `
      <!-- Gradient Background -->
      <rect width="1200" height="630" fill="url(#bgGradient)"/>
      <!-- Decorative elements -->
      <circle cx="100" cy="100" r="200" fill="#8B5CF6" opacity="0.1"/>
      <circle cx="1100" cy="530" r="250" fill="#EC4899" opacity="0.1"/>
    `;

  // Calculate title Y positions based on number of lines
  const titleStartY = featuredImage ? 280 : 280;
  const lineHeight = 60;
  
  const titleLines = lines.map((line, index) => 
    `<text x="600" y="${titleStartY + (index * lineHeight)}" font-family="Arial, sans-serif" font-size="52" font-weight="bold" text-anchor="middle" fill="white" filter="url(#textShadow)">${line}</text>`
  ).join('\n      ');
  
  return `
    <svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
      <defs>
        <linearGradient id="bgGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#0f0f23;stop-opacity:1" />
          <stop offset="50%" style="stop-color:#1a1a2e;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#16213e;stop-opacity:1" />
        </linearGradient>
        <linearGradient id="accentGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" style="stop-color:#8B5CF6;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#EC4899;stop-opacity:1" />
        </linearGradient>
        <linearGradient id="textGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" style="stop-color:#fbbf24;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#f59e0b;stop-opacity:1" />
        </linearGradient>
        <filter id="textShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="4" flood-color="#000000" flood-opacity="0.8"/>
        </filter>
      </defs>
      
      ${backgroundContent}
      
      <!-- Accent line -->
      <rect x="0" y="0" width="1200" height="6" fill="url(#accentGradient)"/>
      
      <!-- Blog badge -->
      <rect x="500" y="140" width="200" height="40" rx="20" fill="url(#accentGradient)" opacity="0.9"/>
      <text x="600" y="168" font-family="Arial, sans-serif" font-size="20" font-weight="bold" text-anchor="middle" fill="white">📝 ব্লগ পোস্ট</text>
      
      <!-- Title -->
      ${titleLines}
      
      <!-- Brand footer -->
      <rect x="0" y="530" width="1200" height="100" fill="rgba(0,0,0,0.5)"/>
      <rect x="420" y="550" width="360" height="50" rx="25" fill="url(#textGradient)" opacity="0.95"/>
      <text x="600" y="585" font-family="Arial, sans-serif" font-size="24" font-weight="bold" text-anchor="middle" fill="#1a1a2e">Bio Caption Bangla</text>
    </svg>
  `;
}

function generateDefaultSVG(): string {
  return `
    <svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bgGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#0f0f23;stop-opacity:1" />
          <stop offset="50%" style="stop-color:#1a1a2e;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#16213e;stop-opacity:1" />
        </linearGradient>
        <linearGradient id="accentGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" style="stop-color:#8B5CF6;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#EC4899;stop-opacity:1" />
        </linearGradient>
        <linearGradient id="textGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" style="stop-color:#fbbf24;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#f59e0b;stop-opacity:1" />
        </linearGradient>
      </defs>
      
      <!-- Background -->
      <rect width="1200" height="630" fill="url(#bgGradient)"/>
      
      <!-- Decorative circles -->
      <circle cx="100" cy="100" r="200" fill="#8B5CF6" opacity="0.1"/>
      <circle cx="1100" cy="530" r="250" fill="#EC4899" opacity="0.1"/>
      <circle cx="600" cy="315" r="400" fill="#8B5CF6" opacity="0.05"/>
      
      <!-- Accent line -->
      <rect x="0" y="0" width="1200" height="6" fill="url(#accentGradient)"/>
      
      <!-- Main icon -->
      <text x="600" y="200" font-size="100" text-anchor="middle">✨</text>
      
      <!-- Title -->
      <text x="600" y="340" font-family="Arial, sans-serif" font-size="64" font-weight="bold" text-anchor="middle" fill="white">বাংলা বায়ো জেনারেটর</text>
      
      <!-- Subtitle -->
      <text x="600" y="420" font-family="Arial, sans-serif" font-size="32" text-anchor="middle" fill="#9ca3af">AI দিয়ে সোশ্যাল মিডিয়া বায়ো তৈরি করুন</text>
      
      <!-- Features -->
      <text x="600" y="520" font-family="Arial, sans-serif" font-size="24" text-anchor="middle" fill="#d1d5db">Facebook • Instagram • YouTube • TikTok • আরও অনেক কিছু</text>
    </svg>
  `;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const path = url.searchParams.get("path") || "/";
    const format = url.searchParams.get("format") || "json"; // json or image
    
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Default meta data
    let meta = {
      title: "বাংলা বায়ো জেনারেটর | AI দিয়ে সোশ্যাল মিডিয়া বায়ো তৈরি করুন",
      description: "বাংলা ভাষায় Facebook, Instagram, YouTube, TikTok ও অন্যান্য সোশ্যাল মিডিয়ার জন্য AI দিয়ে প্রফেশনাল বায়ো তৈরি করুন।",
      image: `${supabaseUrl}/functions/v1/og-image?path=${encodeURIComponent(path)}&format=image`,
      url: `https://bangla-bio.lovable.app${path}`,
      type: "website"
    };

    let svgContent = generateDefaultSVG();

    // Platform bio page
    const platformMatch = path.match(/^\/bio\/([^\/]+)$/);
    if (platformMatch) {
      const platformId = platformMatch[1];
      const { data: platform } = await supabase
        .from("platforms")
        .select("name, label, icon, og_image")
        .eq("name", platformId)
        .single();

      // Check for custom background image parameter (URL param takes priority)
      const imageParam = url.searchParams.get("image");

      if (platform) {
        meta.title = `${platform.label} বায়ো জেনারেটর | ${platform.name} এর জন্য বাংলা বায়ো`;
        meta.description = `${platform.label} এর জন্য AI দিয়ে আকর্ষণীয় বাংলা বায়ো তৈরি করুন। ১০০% ইউনিক ও কাস্টমাইজড বায়ো।`;
        
        // Use URL param first, then database og_image, then undefined
        const backgroundImage = imageParam || platform.og_image || undefined;
        svgContent = generatePlatformSVG(platform.name, platform.label, backgroundImage);
      }
    }

    // Blog post
    const blogMatch = path.match(/^\/blog\/([^\/]+)$/);
    if (blogMatch) {
      const slug = blogMatch[1];
      const { data: post } = await supabase
        .from("posts")
        .select("title, excerpt, meta_description, meta_title, featured_image")
        .eq("slug", slug)
        .eq("status", "published")
        .single();

      // Also check for image parameter (passed from frontend)
      const imageParam = url.searchParams.get("image");
      const titleParam = url.searchParams.get("title");

      if (post) {
        meta.title = post.meta_title || post.title || meta.title;
        meta.description = post.meta_description || post.excerpt || meta.description;
        
        // Use featured image as background in SVG
        const featuredImage = imageParam || post.featured_image;
        const displayTitle = titleParam || post.title || "ব্লগ পোস্ট";
        
        svgContent = generateBlogPostSVG(displayTitle, featuredImage || undefined);
        meta.type = "article";
      } else if (titleParam) {
        // If post not found but title is provided via URL param
        svgContent = generateBlogPostSVG(titleParam, imageParam || undefined);
      }
    }

    // Return image if format=image
    if (format === "image") {
      return new Response(svgContent, {
        headers: {
          ...corsHeaders,
          "Content-Type": "image/svg+xml",
          "Cache-Control": "public, max-age=86400", // Cache for 24 hours
        },
      });
    }

    // Return JSON metadata
    return new Response(JSON.stringify(meta), {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (error) {
    console.error("OG meta error:", error);
    return new Response(
      JSON.stringify({ error: "Failed to get meta data" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

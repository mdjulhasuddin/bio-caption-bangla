import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Bot user agent patterns
const botPatterns = [
  'googlebot', 'bingbot', 'slurp', 'duckduckbot', 'baiduspider',
  'yandexbot', 'sogou', 'exabot', 'facebot', 'facebookexternalhit',
  'twitterbot', 'rogerbot', 'linkedinbot', 'embedly', 'quora link preview',
  'showyoubot', 'outbrain', 'pinterest', 'slackbot', 'vkshare',
  'w3c_validator', 'whatsapp', 'telegram', 'discord', 'applebot'
];

function isBot(userAgent: string): boolean {
  const ua = userAgent.toLowerCase();
  return botPatterns.some(bot => ua.includes(bot));
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const path = url.searchParams.get("path") || "/";
    const userAgent = req.headers.get("user-agent") || "";
    
    // Get Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Default meta data
    const siteUrl = url.searchParams.get("siteUrl") || "https://biocaptionbangla.com";

    let title = "Bio Caption Bangla | বাংলা বায়ো, ক্যাপশন ও স্ট্যাটাস";
    let description =
      "Facebook, Instagram, TikTok, WhatsApp সহ ১৬+ প্ল্যাটফর্মের জন্য বাংলায় বায়ো ও ক্যাপশন তৈরি করুন।";
    let image = `${siteUrl}/og-image.png`;
    let canonicalUrl = `${siteUrl}${path}`;
    let type = "website";

    // Check if it's a blog post
    const blogMatch = path.match(/^\/blog\/([^\/]+)$/);
    if (blogMatch) {
      const slug = blogMatch[1];
      const { data: post } = await supabase
        .from("posts")
        .select("title, excerpt, meta_description, meta_title, featured_image")
        .eq("slug", slug)
        .eq("status", "published")
        .maybeSingle();

      if (post) {
        title = post.meta_title || post.title || title;
        description = post.meta_description || post.excerpt || description;
        if (post.featured_image) image = post.featured_image;
        type = "article";
      }
    }

    // Check if it's a platform bio page
    const platformMatch = path.match(/^\/bio\/([^\/]+)$/);
    if (platformMatch) {
      const platformName = platformMatch[1];
      const { data: platform } = await supabase
        .from("platforms")
        .select("name, label")
        .eq("name", platformName)
        .eq("is_active", true)
        .maybeSingle();

      if (platform) {
        title = `${platform.label} বায়ো তৈরি করুন | Bio Caption Bangla`;
        description = `${platform.label} এর জন্য AI দিয়ে আকর্ষণীয় বাংলা বায়ো তৈরি করুন। ফ্রি ${platform.name} bio generator।`;
      }
    }

    // Generate HTML response for bots
    const html = `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
  
  <!-- Open Graph -->
  <meta property="og:type" content="${type}">
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:image" content="${escapeHtml(image)}">
  <meta property="og:locale" content="bn_BD">
  <meta property="og:site_name" content="বাংলা বায়ো জেনারেটর">
  
  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:url" content="${escapeHtml(canonicalUrl)}">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(image)}">
  
  <!-- Additional SEO -->
  <meta name="robots" content="index, follow">
  <meta name="author" content="বাংলা বায়ো জেনারেটর">
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <p>${escapeHtml(description)}</p>
  <noscript>
    <p>এই সাইটটি দেখতে JavaScript প্রয়োজন। অনুগ্রহ করে আপনার ব্রাউজারে JavaScript চালু করুন।</p>
  </noscript>
</body>
</html>`;

    return new Response(html, {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (error) {
    console.error("Prerender error:", error);
    return new Response(
      JSON.stringify({ error: "Failed to prerender page" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

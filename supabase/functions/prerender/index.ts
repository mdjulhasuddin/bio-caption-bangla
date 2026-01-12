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

    // Site base URL
    const siteUrl = "https://biocaptionbangla.com";
    
    // Default meta data
    let title = "Bio Caption Bangla | বাংলায় সোশ্যাল মিডিয়া বায়ো ও ক্যাপশন তৈরি করুন";
    let description = "Facebook, Instagram, TikTok, WhatsApp সহ ১৬+ প্ল্যাটফর্মের জন্য বাংলায় বায়ো ও ক্যাপশন তৈরি করুন। ১০০% ফ্রি AI টুল, রেজিস্ট্রেশন নেই।";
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
        .single();

      if (post) {
        title = post.meta_title || post.title || title;
        description = post.meta_description || post.excerpt || description;
        if (post.featured_image) {
          image = post.featured_image;
        }
        type = "article";
      }
    }

    // Check if it's a platform bio page
    const platformMatch = path.match(/^\/bio\/([^\/]+)$/);
    if (platformMatch) {
      const platformId = platformMatch[1];
      const { data: platform } = await supabase
        .from("platforms")
        .select("name, label")
        .eq("id", platformId)
        .single();

      if (platform) {
        title = `${platform.label} বায়ো জেনারেটর | ${platform.name} এর জন্য বাংলা বায়ো`;
        description = `${platform.label} এর জন্য AI দিয়ে আকর্ষণীয় বাংলা বায়ো তৈরি করুন। বিভিন্ন মুড ও স্টাইলে প্রফেশনাল ${platform.name} বায়ো জেনারেট করুন বিনামূল্যে।`;
      }
    }

    // Check for other pages
    if (path === "/blog") {
      title = "ব্লগ | Bio Caption Bangla - সোশ্যাল মিডিয়া টিপস";
      description = "সোশ্যাল মিডিয়া বায়ো লেখার টিপস, আইডিয়া এবং গাইড পড়ুন। Facebook, Instagram, TikTok সহ সব প্ল্যাটফর্মের জন্য।";
    } else if (path === "/about") {
      title = "আমাদের সম্পর্কে | Bio Caption Bangla";
      description = "Bio Caption Bangla সম্পর্কে জানুন - আমাদের মিশন, ভিশন এবং কীভাবে আমরা বাংলাদেশি ইউজারদের সাহায্য করছি।";
    } else if (path === "/contact") {
      title = "যোগাযোগ | Bio Caption Bangla";
      description = "আমাদের সাথে যোগাযোগ করুন। আপনার প্রশ্ন, সাজেশন বা ফিডব্যাক শেয়ার করুন।";
    } else if (path === "/privacy-policy") {
      title = "প্রাইভেসি পলিসি | Bio Caption Bangla";
      description = "Bio Caption Bangla এর প্রাইভেসি পলিসি পড়ুন। আমরা কীভাবে আপনার ডেটা সংরক্ষণ ও ব্যবহার করি।";
    } else if (path === "/disclaimer") {
      title = "ডিসক্লেইমার | Bio Caption Bangla";
      description = "Bio Caption Bangla ব্যবহারের শর্তাবলী ও ডিসক্লেইমার পড়ুন।";
    } else if (path === "/image-generator") {
      title = "বায়ো ইমেজ জেনারেটর | Bio Caption Bangla";
      description = "আপনার বায়ো দিয়ে সুন্দর ইমেজ তৈরি করুন। বিভিন্ন থিম ও স্টাইলে বায়ো ইমেজ জেনারেট করুন।";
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
  <meta property="og:site_name" content="Bio Caption Bangla">
  
  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:url" content="${escapeHtml(canonicalUrl)}">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(image)}">
  
  <!-- Additional SEO -->
  <meta name="robots" content="index, follow">
  <meta name="author" content="Bio Caption Bangla">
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

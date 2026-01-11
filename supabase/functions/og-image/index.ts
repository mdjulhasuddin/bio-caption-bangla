import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const path = url.searchParams.get("path") || "/";
    
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Default meta data
    let meta = {
      title: "বাংলা বায়ো জেনারেটর | AI দিয়ে সোশ্যাল মিডিয়া বায়ো তৈরি করুন",
      description: "বাংলা ভাষায় Facebook, Instagram, YouTube, TikTok ও অন্যান্য সোশ্যাল মিডিয়ার জন্য AI দিয়ে প্রফেশনাল বায়ো তৈরি করুন।",
      image: "https://gdgughttpsetlqplqmnn.supabase.co/storage/v1/object/public/public-assets/og-image.png",
      url: `https://bangla-bio.lovable.app${path}`,
      type: "website"
    };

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

      if (post) {
        meta.title = post.meta_title || post.title || meta.title;
        meta.description = post.meta_description || post.excerpt || meta.description;
        if (post.featured_image) {
          meta.image = post.featured_image;
        }
        meta.type = "article";
      }
    }

    // Platform bio page
    const platformMatch = path.match(/^\/bio\/([^\/]+)$/);
    if (platformMatch) {
      const platformId = platformMatch[1];
      const { data: platform } = await supabase
        .from("platforms")
        .select("name, label")
        .eq("id", platformId)
        .single();

      if (platform) {
        meta.title = `${platform.label} বায়ো জেনারেটর | ${platform.name} এর জন্য বাংলা বায়ো`;
        meta.description = `${platform.label} এর জন্য AI দিয়ে আকর্ষণীয় বাংলা বায়ো তৈরি করুন।`;
      }
    }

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

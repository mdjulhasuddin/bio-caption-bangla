import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const xmlHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Content-Type": "application/xml; charset=utf-8",
  "Cache-Control": "public, max-age=3600",
};

serve(async (req) => {
  // Preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: xmlHeaders });
  }

  try {
    const url = new URL(req.url);
    const siteUrl = url.searchParams.get("siteUrl") || "https://biocaptionbangla.com";

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    // 🔹 Fetch posts
    const { data: posts } = await supabase.from("posts").select("slug, updated_at").eq("published", true);

    // 🔹 Fetch categories
    const { data: categories } = await supabase.from("categories").select("slug");

    let urls = "";

    // Homepage
    urls += `
  <url>
    <loc>${siteUrl}/</loc>
    <priority>1.0</priority>
  </url>`;

    // Blog index
    urls += `
  <url>
    <loc>${siteUrl}/blog</loc>
    <priority>0.9</priority>
  </url>`;

    // Posts
    if (posts) {
      for (const post of posts) {
        urls += `
  <url>
    <loc>${siteUrl}/blog/${post.slug}</loc>
    <lastmod>${new Date(post.updated_at).toISOString()}</lastmod>
    <priority>0.8</priority>
  </url>`;
      }
    }

    // Categories
    if (categories) {
      for (const cat of categories) {
        urls += `
  <url>
    <loc>${siteUrl}/blog/category/${cat.slug}</loc>
    <priority>0.6</priority>
  </url>`;
      }
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;

    return new Response(xml, {
      status: 200,
      headers: xmlHeaders,
    });
  } catch (error) {
    // ❗ Even error must return XML (Google strict)
    const emptyXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>`;

    return new Response(emptyXml, {
      status: 200,
      headers: xmlHeaders,
    });
  }
});

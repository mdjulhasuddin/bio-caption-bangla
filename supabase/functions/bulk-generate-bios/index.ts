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
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY");

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Check admin auth
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check if user is admin
    const { data: roleData } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .single();

    if (!roleData) {
      return new Response(JSON.stringify({ error: "Admin access required" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { platform, topic, count = 10 } = await req.json();

    if (!platform || !topic) {
      return new Response(JSON.stringify({ error: "Platform and topic are required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const actualCount = Math.min(count, 100);

    // Get platform-specific instructions
    const platformInstructions: Record<string, string> = {
      facebook: "ফেসবুক স্ট্যাটাস ও বায়ো স্টাইলে",
      instagram: "ইনস্টাগ্রাম বায়ো স্টাইলে, ছোট ও আকর্ষণীয়",
      tiktok: "টিকটক বায়ো স্টাইলে, ট্রেন্ডি ও মজার",
      youtube: "ইউটিউব চ্যানেল বায়ো স্টাইলে",
      whatsapp: "হোয়াটসঅ্যাপ স্ট্যাটাস স্টাইলে",
      twitter: "টুইটার বায়ো স্টাইলে, সংক্ষিপ্ত",
      linkedin: "লিংকডইন প্রোফেশনাল বায়ো স্টাইলে",
      threads: "থ্রেডস বায়ো স্টাইলে, ক্যাজুয়াল",
      pinterest: "পিনটারেস্ট বায়ো স্টাইলে, ক্রিয়েটিভ",
      telegram: "টেলিগ্রাম চ্যানেল বায়ো স্টাইলে",
      discord: "ডিসকর্ড সার্ভার বায়ো স্টাইলে",
      reddit: "রেডিট ইউজার বায়ো স্টাইলে",
      snapchat: "স্ন্যাপচ্যাট বায়ো স্টাইলে, ফান",
      tumblr: "টাম্বলার বায়ো স্টাইলে, আর্টিস্টিক",
      quora: "কোরা বায়ো স্টাইলে, ইনফরমেটিভ",
      wechat: "উইচ্যাট স্ট্যাটাস স্টাইলে",
    };

    const topicInstructions: Record<string, string> = {
      love: "প্রেম ও ভালোবাসা বিষয়ক",
      motivation: "অনুপ্রেরণামূলক",
      friendship: "বন্ধুত্ব বিষয়ক",
      life: "জীবন দর্শন বিষয়ক",
      fashion: "ফ্যাশন ও স্টাইল বিষয়ক",
      fun: "মজার ও হাস্যকর",
      creator: "কন্টেন্ট ক্রিয়েটর বিষয়ক",
      status: "সাধারণ স্ট্যাটাস",
      thoughts: "মনের ভাবনা বিষয়ক",
      professional: "প্রোফেশনাল বিষয়ক",
      career: "ক্যারিয়ার বিষয়ক",
      casual: "ক্যাজুয়াল ও সাধারণ",
      creative: "ক্রিয়েটিভ ও শৈল্পিক",
      channel: "চ্যানেল পরিচিতি বিষয়ক",
      gaming: "গেমিং বিষয়ক",
      discussion: "আলোচনা বিষয়ক",
      moments: "মুহূর্ত সম্পর্কিত",
      artistic: "শৈল্পিক বিষয়ক",
      knowledge: "জ্ঞান বিষয়ক",
      communication: "যোগাযোগ বিষয়ক",
      general: "সাধারণ বিষয়ক",
    };

    const platformText = platformInstructions[platform] || platform;
    const topicText = topicInstructions[topic] || topic;

    const systemPrompt = `তুমি একজন বাংলা সোশ্যাল মিডিয়া বায়ো ও ক্যাপশন লেখক। তোমার কাজ হলো আকর্ষণীয়, সৃজনশীল এবং প্ল্যাটফর্ম-উপযোগী বায়ো/ক্যাপশন তৈরি করা।

গুরুত্বপূর্ণ নিয়ম:
- শুধুমাত্র বাংলায় লিখবে
- প্রতিটি বায়ো ইউনিক হতে হবে
- ইমোজি ব্যবহার করতে পারো
- প্ল্যাটফর্মের স্টাইল মেনে চলবে
- সংক্ষিপ্ত কিন্তু অর্থবহ হতে হবে`;

    const userPrompt = `${platformText} ${topicText} ${actualCount}টি ইউনিক বাংলা বায়ো/ক্যাপশন তৈরি করো।

প্রতিটি বায়ো আলাদা লাইনে লিখো। শুধু বায়োগুলো লিখো, অন্য কিছু লিখো না। নম্বর দিও না।`;

    if (!lovableApiKey) {
      return new Response(JSON.stringify({ error: "AI API key not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log(`Generating ${actualCount} bios for ${platform}/${topic}`);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI API error:", errorText);
      return new Response(JSON.stringify({ error: "AI generation failed" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const generatedContent = data.choices?.[0]?.message?.content || "";

    // Parse bios (split by newlines, filter empty lines)
    const bios = generatedContent
      .split("\n")
      .map((line: string) => line.trim())
      .filter((line: string) => line.length > 5 && line.length < 500)
      .slice(0, actualCount);

    if (bios.length === 0) {
      return new Response(JSON.stringify({ error: "No valid bios generated" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Insert bios into database
    const biosToInsert = bios.map((content: string) => ({
      platform,
      topic,
      content,
      language: "bn",
    }));

    const { error: insertError } = await supabase
      .from("fallback_bios")
      .insert(biosToInsert);

    if (insertError) {
      console.error("Insert error:", insertError);
      return new Response(JSON.stringify({ error: "Failed to save bios" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log(`Successfully generated and saved ${bios.length} bios`);

    return new Response(
      JSON.stringify({ success: true, generated: bios.length }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Bulk generate error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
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
  autoSaveEnabled?: boolean;
}

interface ProviderResult {
  success: boolean;
  bio?: string;
  error?: string;
  provider: string;
}

function normalizeKey(input: unknown) {
  return String(input ?? "").trim().toLowerCase();
}

async function pickFallbackBio(
  supabase: any,
  platformKey: string,
  topicCandidates: string[],
): Promise<{ bio: { id: string; content: string }; topic: string } | null> {
  for (const topic of topicCandidates) {
    const topicKey = normalizeKey(topic);
    if (!topicKey) continue;

    // Use ILIKE so legacy mixed-case rows still match.
    const { data, error } = await supabase
      .from("fallback_bios")
      .select("id, content")
      .ilike("platform", platformKey)
      .ilike("topic", topicKey);

    if (!error && data && data.length > 0) {
      const randomIndex = Math.floor(Math.random() * data.length);
      return { bio: data[randomIndex], topic: topicKey };
    }
  }

  return null;
}

// Helper function to try Lovable AI Gateway
async function tryLovableGateway(systemPrompt: string, userPrompt: string): Promise<ProviderResult> {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  if (!LOVABLE_API_KEY) {
    return { success: false, error: "No Lovable API key", provider: "lovable" };
  }

  console.log("Trying Lovable AI Gateway...");
  try {
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Lovable Gateway error:", response.status, errorText);
      return { success: false, error: `Lovable: ${response.status}`, provider: "lovable" };
    }

    const data = await response.json();
    const bio = data.choices?.[0]?.message?.content || "";
    console.log("Lovable Gateway success!");
    return { success: true, bio, provider: "lovable" };
  } catch (err) {
    console.error("Lovable Gateway exception:", err);
    return { success: false, error: String(err), provider: "lovable" };
  }
}

// Helper function to try OpenRouter
async function tryOpenRouter(systemPrompt: string, userPrompt: string, apiKey: string, model: string): Promise<ProviderResult> {
  if (!apiKey) {
    return { success: false, error: "No OpenRouter API key", provider: "openrouter" };
  }

  console.log("Trying OpenRouter...");
  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://biocaptionbangla.com",
        "X-Title": "BioCaptionBangla",
      },
      body: JSON.stringify({
        model: model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        temperature: 0.9,
        max_tokens: 500,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenRouter error:", response.status, errorText);
      return { success: false, error: `OpenRouter: ${response.status}`, provider: "openrouter" };
    }

    const data = await response.json();
    const bio = data.choices?.[0]?.message?.content || "";
    console.log("OpenRouter success!");
    return { success: true, bio, provider: "openrouter" };
  } catch (err) {
    console.error("OpenRouter exception:", err);
    return { success: false, error: String(err), provider: "openrouter" };
  }
}

// Helper function to try Gemini
async function tryGemini(systemPrompt: string, userPrompt: string, apiKey: string, model: string): Promise<ProviderResult> {
  if (!apiKey) {
    return { success: false, error: "No Gemini API key", provider: "gemini" };
  }

  console.log("Trying Gemini...");
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
          generationConfig: { temperature: 0.9, maxOutputTokens: 500 },
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Gemini error:", response.status, errorText);
      return { success: false, error: `Gemini: ${response.status}`, provider: "gemini" };
    }

    const data = await response.json();
    const bio = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    console.log("Gemini success!");
    return { success: true, bio, provider: "gemini" };
  } catch (err) {
    console.error("Gemini exception:", err);
    return { success: false, error: String(err), provider: "gemini" };
  }
}

// Helper function to try OpenAI
async function tryOpenAI(systemPrompt: string, userPrompt: string, apiKey: string, model: string): Promise<ProviderResult> {
  if (!apiKey) {
    return { success: false, error: "No OpenAI API key", provider: "openai" };
  }

  console.log("Trying OpenAI...");
  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        temperature: 0.9,
        max_tokens: 500,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenAI error:", response.status, errorText);
      return { success: false, error: `OpenAI: ${response.status}`, provider: "openai" };
    }

    const data = await response.json();
    const bio = data.choices?.[0]?.message?.content || "";
    console.log("OpenAI success!");
    return { success: true, bio, provider: "openai" };
  } catch (err) {
    console.error("OpenAI exception:", err);
    return { success: false, error: String(err), provider: "openai" };
  }
}

// Helper function to get mood-specific style guide
function getMoodStyleGuide(mood: string): string {
  const moodKey = normalizeKey(mood);
  const styleGuides: Record<string, string> = {
    bio: "সংক্ষিপ্ত পরিচয়মূলক, ব্যক্তিত্ব প্রকাশক",
    status: "মনের ভাব প্রকাশ, বর্তমান অবস্থা",
    "facebook-status": "মনের ভাব প্রকাশ, বর্তমান অবস্থা",
    happy: "আনন্দময়, পজিটিভ ভাইব, উৎফুল্ল",
    sad: "আবেগপূর্ণ, মনমরা, গভীর অনুভূতি",
    birthday: "উৎসবমুখর, শুভেচ্ছা, আনন্দ",
    love: "রোমান্টিক, হৃদয়স্পর্শী, ভালোবাসার প্রকাশ",
    attitude: "আত্মবিশ্বাসী, বলিষ্ঠ, স্বকীয়",
    motivational: "অনুপ্রেরণামূলক, উৎসাহব্যঞ্জক",
    motivation: "অনুপ্রেরণামূলক, উৎসাহব্যঞ্জক",
    professional: "পেশাদার, ফর্মাল, বিশ্বাসযোগ্য",
    student: "শিক্ষার্থী জীবন, পড়াশোনা কেন্দ্রিক",
    aesthetic: "শৈল্পিক, সুন্দর, ভিজ্যুয়ালি আকর্ষণীয়",
    funny: "হাস্যরসাত্মক, মজার, বিনোদনমূলক",
    fun: "মজাদার, হালকা মেজাজের",
    islamic: "ইসলামিক, ধর্মীয়, আধ্যাত্মিক",
    friendship: "বন্ধুত্বপূর্ণ, সম্পর্ক কেন্দ্রিক",
    life: "জীবনমুখী, দার্শনিক, অভিজ্ঞতা ভিত্তিক",
    creative: "সৃজনশীল, অনন্য, কল্পনাপ্রবণ",
    gaming: "গেমিং সম্পর্কিত, এনার্জেটিক",
    gamer: "গেমার লাইফস্টাইল, গেমিং প্যাশন",
    fashion: "ফ্যাশন সচেতন, স্টাইলিশ",
    travel: "ভ্রমণ প্রেমী, অ্যাডভেঞ্চার",
    food: "খাবার প্রেমী, ফুডি ভাইব",
    caption: "ছবির জন্য উপযুক্ত ক্যাপশন",
    trending: "ট্রেন্ডি, আপডেটেড, ভাইরাল স্টাইল",
    channel: "চ্যানেল/পেজ বর্ণনা",
    creator: "কন্টেন্ট ক্রিয়েটর স্টাইল",
    tech: "টেকনোলজি সম্পর্কিত",
    minimal: "মিনিমালিস্ট, সংক্ষিপ্ত",
    casual: "ক্যাজুয়াল, সহজ সরল",
  };
  return styleGuides[moodKey] || "সাধারণ স্টাইল, আকর্ষণীয়";
}

// Helper function to get content type based on mood
function getContentType(mood: string): string {
  const moodKey = normalizeKey(mood);
  const contentTypes: Record<string, string> = {
    bio: "বায়ো",
    status: "স্ট্যাটাস",
    "facebook-status": "স্ট্যাটাস",
    caption: "ক্যাপশন",
    about: "অ্যাবাউট",
    headline: "হেডলাইন",
    channel: "চ্যানেল বর্ণনা",
  };
  return contentTypes[moodKey] || "কন্টেন্ট";
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { platform, platformNameBn, mood, moodLabel, userInput } = await req.json();

    // Input validation - prevent oversized inputs and potential abuse
    const MAX_PLATFORM_LENGTH = 100;
    const MAX_MOOD_LENGTH = 100;
    const MAX_USER_INPUT_LENGTH = 2000;

    if (platform && String(platform).length > MAX_PLATFORM_LENGTH) {
      return new Response(
        JSON.stringify({ error: "প্ল্যাটফর্ম নাম খুব বড়। সর্বোচ্চ ১০০ অক্ষর।" }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (platformNameBn && String(platformNameBn).length > MAX_PLATFORM_LENGTH) {
      return new Response(
        JSON.stringify({ error: "প্ল্যাটফর্ম নাম খুব বড়। সর্বোচ্চ ১০০ অক্ষর।" }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (mood && String(mood).length > MAX_MOOD_LENGTH) {
      return new Response(
        JSON.stringify({ error: "মুড নাম খুব বড়। সর্বোচ্চ ১০০ অক্ষর।" }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (moodLabel && String(moodLabel).length > MAX_MOOD_LENGTH) {
      return new Response(
        JSON.stringify({ error: "মুড লেবেল খুব বড়। সর্বোচ্চ ১০০ অক্ষর।" }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (userInput && String(userInput).length > MAX_USER_INPUT_LENGTH) {
      return new Response(
        JSON.stringify({ error: "ইনপুট খুব বড়। সর্বোচ্চ ২০০০ অক্ষর।" }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: settingsData, error: settingsError } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", "ai_provider_settings")
      .maybeSingle();

    if (settingsError) {
      console.error("Error fetching AI settings:", settingsError);
    }

    const settings: AISettings = settingsData?.value as AISettings || {
      provider: "openrouter",
      geminiApiKey: "",
      openaiApiKey: "",
      openrouterApiKey: "",
      geminiModel: "gemini-2.0-flash",
      openaiModel: "gpt-4o-mini",
      openrouterModel: "google/gemini-2.0-flash-exp:free",
      isEnabled: true,
    };

    // If AI is disabled, skip directly to fallback bios
    if (!settings.isEnabled) {
      console.log("AI is disabled, using fallback bios from database...");

      const platformKey = normalizeKey(platform);
      const moodKey = normalizeKey(mood);

      // Map mood to topic for fallback (category mapping)
      const moodToTopic: Record<string, string> = {
        // Love/Romance
        love: "love",
        // Motivation
        motivational: "motivation",
        motivation: "motivation",
        attitude: "motivation",
        // Islamic/Religious
        islamic: "islamic",
        // Friendship
        friendship: "friendship",
        // Life
        life: "life",
        happy: "life",
        sad: "life",
        birthday: "life",
        // Professional
        professional: "professional",
        career: "career",
        job: "career",
        entrepreneur: "career",
        headline: "professional",
        student: "professional",
        // Fun/Entertainment
        fun: "fun",
        funny: "fun",
        trending: "fun",
        dance: "fun",
        diy: "fun",
        // Status
        status: "status",
        about: "status",
        busy: "status",
        // Bio
        bio: "bio",
        // Creative
        aesthetic: "creative",
        creative: "creative",
        art: "artistic",
        poetry: "artistic",
        // Fashion
        fashion: "fashion",
        // Gaming
        gamer: "gaming",
        gaming: "gaming",
        anime: "gaming",
        server: "gaming",
        // Knowledge
        knowledge: "knowledge",
        expert: "knowledge",
        writer: "knowledge",
        // Channel/Creator
        channel: "channel",
        creator: "creator",
        vlog: "creator",
        educational: "creator",
        music: "creator",
        // Tech
        tech: "discussion",
        // Social
        casual: "casual",
        minimal: "casual",
        // Moments
        snap: "moments",
        streak: "moments",
        // Communication
        business: "communication",
        group: "channel",
        // Discussion/Thoughts
        meme: "discussion",
        political: "thoughts",
        tweet: "thoughts",
        // Travel/Food
        travel: "general",
        food: "general",
        // Caption
        caption: "general",
      };

      const mappedTopic = moodToTopic[moodKey] || "general";

      // IMPORTANT: try exact mood first (so new/edited moods still work), then mapped category, then general
      const topicCandidates = [moodKey, mappedTopic, "general"];

      const picked = await pickFallbackBio(supabase, platformKey, topicCandidates);

      if (picked) {
        console.log("Using fallback bio (AI disabled):", picked.bio.id);

        // Track fallback usage
        try {
          await supabase.from("fallback_usage").insert({
            platform: platformKey,
            topic: picked.topic,
            fallback_bio_id: picked.bio.id,
          });
        } catch (e) {
          console.error("Track error:", e);
        }

        return new Response(
          JSON.stringify({
            bio: picked.bio.content,
            provider: "fallback",
            isFallback: true,
            aiDisabled: true,
          }),
          {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      // No fallback bios found
      return new Response(
        JSON.stringify({
          error:
            "AI বন্ধ আছে এবং ডাটাবেজে কোন ফলব্যাক বায়ো নেই। অ্যাডমিন প্যানেল থেকে ফলব্যাক বায়ো যোগ করুন।",
          aiDisabled: true,
          noFallback: true,
          debug: { platform: platformKey, mood: moodKey, topicCandidates },
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    console.log(`Generating bio for platform: ${platform}, mood: ${mood}`);

    const systemPrompt = `তুমি একজন বাংলা সোশ্যাল মিডিয়া কন্টেন্ট জেনারেটর। তোমার একমাত্র কাজ হল ব্যবহারকারীর সিলেক্ট করা প্ল্যাটফর্ম ও টাইপ/মুড অনুযায়ী শুধুমাত্র বায়ো, ক্যাপশন বা স্ট্যাটাস লেখা।

⚠️ কঠোর নিয়ম (অবশ্যই মানতে হবে):
1. শুধুমাত্র "${moodLabel}" টাইপের কন্টেন্ট দিবে
2. কোন ভূমিকা, ব্যাখ্যা, বা অতিরিক্ত কথা লিখবে না
3. কোন থার্ড পার্টি তথ্য, লিংক, বা রেফারেন্স দিবে না
4. "এখানে আপনার বায়ো", "আশা করি পছন্দ হবে" এরকম কিছু লিখবে না
5. শুধুমাত্র চূড়ান্ত কন্টেন্ট (বায়ো/ক্যাপশন/স্ট্যাটাস) দিবে
6. কোন প্রশ্ন করবে না, কোন পরামর্শ দিবে না

📝 ফরম্যাট নিয়ম:
- শুধুমাত্র বাংলায় লিখবে
- উপযুক্ত ইমোজি ব্যবহার করবে (অতিরিক্ত নয়)
- ${platformNameBn} প্ল্যাটফর্মের জন্য উপযুক্ত দৈর্ঘ্যে রাখবে
- প্রতিটি লাইন নতুন লাইনে শুরু হবে
- কপি-পেস্ট করার জন্য প্রস্তুত থাকবে

🎯 "${moodLabel}" টাইপের জন্য স্টাইল:
${getMoodStyleGuide(mood)}

রেসপন্স: শুধুমাত্র ফাইনাল কন্টেন্ট, অন্য কিছু না।`;

    const userPrompt = userInput 
      ? `"${moodLabel}" টাইপের একটি ${getContentType(mood)} লিখো। বিষয়: "${userInput}"`
      : `"${moodLabel}" টাইপের একটি ${getContentType(mood)} লিখো।`;

    // Helper function to auto-save generated bio to fallback_bios
    const autoSaveBio = async (bio: string, platformKey: string, moodKey: string) => {
      if (!settings.autoSaveEnabled) return;
      
      try {
        // Check if similar bio already exists
        const { data: existing } = await supabase
          .from("fallback_bios")
          .select("id")
          .ilike("platform", platformKey)
          .ilike("topic", moodKey)
          .eq("content", bio.trim())
          .maybeSingle();
        
        if (!existing) {
          await supabase.from("fallback_bios").insert({
            platform: platformKey.toLowerCase(),
            topic: moodKey.toLowerCase(),
            content: bio.trim(),
            language: "bn",
          });
          console.log("Auto-saved AI generated bio to fallback_bios");
        } else {
          console.log("Bio already exists in fallback_bios, skipping save");
        }
      } catch (saveError) {
        console.error("Failed to auto-save bio:", saveError);
      }
    };

    const platformKey = normalizeKey(platform);
    const moodKey = normalizeKey(mood);

    // Fallback chain: Lovable Gateway → OpenRouter → Gemini → OpenAI
    const errors: string[] = [];
    let result: ProviderResult;

    // 1. Try Lovable Gateway first
    result = await tryLovableGateway(systemPrompt, userPrompt);
    if (result.success && result.bio) {
      // Auto-save to fallback_bios if enabled
      await autoSaveBio(result.bio, platformKey, moodKey);
      return new Response(JSON.stringify({ bio: result.bio, provider: result.provider }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (result.error) errors.push(result.error);

    // 2. Try OpenRouter
    result = await tryOpenRouter(systemPrompt, userPrompt, settings.openrouterApiKey, settings.openrouterModel);
    if (result.success && result.bio) {
      await autoSaveBio(result.bio, platformKey, moodKey);
      return new Response(JSON.stringify({ bio: result.bio, provider: result.provider }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (result.error) errors.push(result.error);

    // 3. Try Gemini
    result = await tryGemini(systemPrompt, userPrompt, settings.geminiApiKey, settings.geminiModel);
    if (result.success && result.bio) {
      await autoSaveBio(result.bio, platformKey, moodKey);
      return new Response(JSON.stringify({ bio: result.bio, provider: result.provider }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (result.error) errors.push(result.error);

    // 4. Try OpenAI
    result = await tryOpenAI(systemPrompt, userPrompt, settings.openaiApiKey, settings.openaiModel);
    if (result.success && result.bio) {
      await autoSaveBio(result.bio, platformKey, moodKey);
      return new Response(JSON.stringify({ bio: result.bio, provider: result.provider }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (result.error) errors.push(result.error);

// All providers failed - try fallback from database
    console.log("All AI providers failed, trying fallback bios...");
    
    // Map mood to topic for fallback
    const moodToTopic: Record<string, string> = {
      // Love/Romance
      love: "love",
      // Motivation
      motivational: "motivation",
      motivation: "motivation",
      attitude: "motivation",
      // Islamic/Religious
      islamic: "islamic",
      // Friendship
      friendship: "friendship",
      // Life
      life: "life",
      happy: "life",
      sad: "life",
      birthday: "life",
      // Professional
      professional: "professional",
      career: "career",
      job: "career",
      entrepreneur: "career",
      headline: "professional",
      student: "professional",
      // Fun/Entertainment
      fun: "fun",
      funny: "fun",
      trending: "fun",
      dance: "fun",
      diy: "fun",
      // Status
      status: "status",
      about: "status",
      bio: "bio",
      busy: "status",
      // Creative
      aesthetic: "creative",
      creative: "creative",
      art: "artistic",
      poetry: "artistic",
      // Fashion
      fashion: "fashion",
      // Gaming
      gamer: "gaming",
      gaming: "gaming",
      anime: "gaming",
      server: "gaming",
      // Knowledge
      knowledge: "knowledge",
      expert: "knowledge",
      writer: "knowledge",
      // Channel/Creator
      channel: "channel",
      creator: "creator",
      vlog: "creator",
      educational: "creator",
      music: "creator",
      // Tech
      tech: "discussion",
      // Social
      casual: "casual",
      minimal: "casual",
      // Moments
      snap: "moments",
      streak: "moments",
      // Communication
      business: "communication",
      group: "channel",
      // Discussion
      meme: "discussion",
      political: "thoughts",
      tweet: "thoughts",
      // Travel/Food
      travel: "general",
      food: "general",
      // Caption
      caption: "general",
    };
    
    const fbPlatformKey = normalizeKey(platform);
    const fbMoodKey = normalizeKey(mood);

    const topic = moodToTopic[fbMoodKey] || "general";

    // Try exact mood first, then mapped topic, then general
    const topicCandidates = [fbMoodKey, topic, "general"];

    const picked = await pickFallbackBio(supabase, fbPlatformKey, topicCandidates);

    if (picked) {
      console.log("Using fallback bio from database");

      // Track fallback usage
      try {
        await supabase.from("fallback_usage").insert({
          platform: fbPlatformKey,
          topic: picked.topic,
          fallback_bio_id: picked.bio.id,
        });
      } catch (trackError) {
        console.error("Failed to track fallback usage:", trackError);
      }

      return new Response(
        JSON.stringify({
          bio: picked.bio.content,
          provider: "fallback",
          isFallback: true,
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Absolute last resort - return error
    console.error("All providers failed and no fallback bios found:", errors);
    return new Response(JSON.stringify({
      error: "সব AI সার্ভিস এই মুহূর্তে ব্যস্ত। কিছুক্ষণ পর আবার চেষ্টা করুন।",
      retryAfterSeconds: 30,
      details: errors.join(", "),
    }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Error in generate-bio function:", error);
    // Return 200 with error payload so client can show toast gracefully
    return new Response(JSON.stringify({
      error: "বায়ো তৈরিতে সমস্যা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।",
      retryAfterSeconds: 30,
    }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface NotificationRequest {
  title: string;
  message: string;
  url?: string;
  icon?: string;
  image?: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log("Starting push notification request...");

    // Verify admin access
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      console.error("No authorization header provided");
      return new Response(
        JSON.stringify({ error: "অথরাইজেশন হেডার নেই" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // Check if user is admin
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      console.error("Auth error:", authError);
      return new Response(
        JSON.stringify({ error: "ব্যবহারকারী যাচাই করা যায়নি" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: roles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin");

    if (!roles || roles.length === 0) {
      console.error("User is not admin:", user.id);
      return new Response(
        JSON.stringify({ error: "শুধুমাত্র অ্যাডমিনরা নোটিফিকেশন পাঠাতে পারেন" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get PushAlert API key
    const pushAlertApiKey = Deno.env.get("PUSHALERT_API_KEY");
    if (!pushAlertApiKey) {
      console.error("PUSHALERT_API_KEY not configured");
      return new Response(
        JSON.stringify({ error: "PushAlert API Key কনফিগার করা হয়নি" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { title, message, url, icon, image }: NotificationRequest = await req.json();

    if (!title || !message) {
      return new Response(
        JSON.stringify({ error: "টাইটেল এবং মেসেজ আবশ্যক" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Sending notification:", { title, message, url });

    // Send notification via PushAlert API
    const pushAlertPayload: Record<string, string> = {
      title,
      message,
    };

    if (url) pushAlertPayload.url = url;
    if (icon) pushAlertPayload.icon = icon;
    if (image) pushAlertPayload.large_image = image;

    const response = await fetch("https://api.pushalert.co/rest/v1/send", {
      method: "POST",
      headers: {
        "Authorization": `api_key=${pushAlertApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(pushAlertPayload),
    });

    const responseText = await response.text();
    console.log("PushAlert API response:", response.status, responseText);

    let responseData;
    try {
      responseData = JSON.parse(responseText);
    } catch {
      responseData = { raw: responseText };
    }

    if (!response.ok) {
      console.error("PushAlert API error:", responseData);
      return new Response(
        JSON.stringify({ error: "নোটিফিকেশন পাঠাতে সমস্যা হয়েছে", details: responseData }),
        { status: response.status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Notification sent successfully");

    return new Response(
      JSON.stringify({ success: true, data: responseData }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error in send-push-notification:", errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
};

serve(handler);

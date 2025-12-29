import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface ContactEmailRequest {
  name: string;
  email: string;
  subject: string;
  message: string;
}

const sendEmail = async (to: string[], subject: string, html: string) => {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${RESEND_API_KEY}`,
    },
    body: JSON.stringify({
      from: "Bio Caption বাংলা <onboarding@resend.dev>",
      to,
      subject,
      html,
    }),
  });

  if (!res.ok) {
    const error = await res.text();
    throw new Error(`Failed to send email: ${error}`);
  }

  return res.json();
};

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { name, email, subject, message }: ContactEmailRequest = await req.json();

    // Validate input
    if (!name || !email || !subject || !message) {
      console.error("Missing required fields");
      return new Response(
        JSON.stringify({ error: "সব ফিল্ড পূরণ করা আবশ্যক" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      console.error("Invalid email format:", email);
      return new Response(
        JSON.stringify({ error: "সঠিক ইমেইল প্রদান করুন" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Get contact email from site settings
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: settingData, error: settingError } = await supabase
      .from("site_settings")
      .select("setting_value")
      .eq("setting_key", "contact_email")
      .single();

    if (settingError) {
      console.error("Error fetching contact email setting:", settingError);
    }

    const contactEmail = settingData?.setting_value || "contact@biocaptionbangla.com";
    console.log("Sending contact email to:", contactEmail);

    // Send email to admin
    const adminEmailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #6366f1; border-bottom: 2px solid #6366f1; padding-bottom: 10px;">
          নতুন যোগাযোগ বার্তা
        </h2>
        
        <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 10px 0;"><strong>নাম:</strong> ${name}</p>
          <p style="margin: 10px 0;"><strong>ইমেইল:</strong> ${email}</p>
          <p style="margin: 10px 0;"><strong>বিষয়:</strong> ${subject}</p>
        </div>
        
        <div style="background: #fff; border: 1px solid #e5e7eb; padding: 20px; border-radius: 8px;">
          <h3 style="color: #374151; margin-top: 0;">বার্তা:</h3>
          <p style="color: #4b5563; line-height: 1.6;">${message.replace(/\n/g, '<br>')}</p>
        </div>
        
        <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #6b7280; font-size: 12px;">
          <p>এই ইমেইলটি Bio Caption বাংলা ওয়েবসাইট থেকে পাঠানো হয়েছে।</p>
        </div>
      </div>
    `;

    await sendEmail([contactEmail], `নতুন যোগাযোগ বার্তা: ${subject}`, adminEmailHtml);
    console.log("Email sent successfully to admin");

    // Send confirmation email to user
    const userEmailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #6366f1;">ধন্যবাদ, ${name}!</h2>
        
        <p style="color: #4b5563; line-height: 1.6;">
          আপনার বার্তা সফলভাবে পাঠানো হয়েছে। আমরা যত দ্রুত সম্ভব আপনার সাথে যোগাযোগ করব।
        </p>
        
        <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="color: #374151; margin-top: 0;">আপনার বার্তার সারসংক্ষেপ:</h3>
          <p style="margin: 10px 0;"><strong>বিষয়:</strong> ${subject}</p>
          <p style="margin: 10px 0;"><strong>বার্তা:</strong></p>
          <p style="color: #4b5563;">${message.replace(/\n/g, '<br>')}</p>
        </div>
        
        <p style="color: #4b5563;">
          সাধারণত আমরা ২৪ ঘণ্টার মধ্যে উত্তর দেওয়ার চেষ্টা করি।
        </p>
        
        <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #6b7280; font-size: 12px;">
          <p>Bio Caption বাংলা টিম</p>
          <a href="https://biocaptionbangla.com" style="color: #6366f1;">biocaptionbangla.com</a>
        </div>
      </div>
    `;

    await sendEmail([email], "আপনার বার্তা পেয়েছি! - Bio Caption বাংলা", userEmailHtml);
    console.log("Confirmation email sent to user:", email);

    return new Response(
      JSON.stringify({ success: true, message: "ইমেইল সফলভাবে পাঠানো হয়েছে" }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in send-contact-email function:", error);
    return new Response(
      JSON.stringify({ error: error.message || "ইমেইল পাঠাতে সমস্যা হয়েছে" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);

import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// Rate limiting: Track requests per IP (in-memory, resets on function restart)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_MAX = 5; // Max 5 requests
const RATE_LIMIT_WINDOW = 60 * 60 * 1000; // Per hour (in milliseconds)

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(ip);
  
  if (!record || now > record.resetTime) {
    // Reset or create new record
    rateLimitMap.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return false;
  }
  
  if (record.count >= RATE_LIMIT_MAX) {
    return true;
  }
  
  record.count++;
  return false;
}

// Input validation with length limits
function validateInput(name: string, email: string, subject: string, message: string): { valid: boolean; error?: string } {
  // Check required fields
  if (!name || !email || !subject || !message) {
    return { valid: false, error: "সব ফিল্ড পূরণ করা আবশ্যক" };
  }
  
  // Validate lengths
  if (name.length > 100) {
    return { valid: false, error: "নাম ১০০ অক্ষরের বেশি হতে পারবে না" };
  }
  if (email.length > 255) {
    return { valid: false, error: "ইমেইল ২৫৫ অক্ষরের বেশি হতে পারবে না" };
  }
  if (subject.length > 200) {
    return { valid: false, error: "বিষয় ২০০ অক্ষরের বেশি হতে পারবে না" };
  }
  if (message.length > 5000) {
    return { valid: false, error: "বার্তা ৫০০০ অক্ষরের বেশি হতে পারবে না" };
  }
  
  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { valid: false, error: "সঠিক ইমেইল প্রদান করুন" };
  }
  
  return { valid: true };
}

// Sanitize user input for HTML email (prevent XSS in emails)
function sanitizeForHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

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
    // Rate limiting check using IP from headers
    const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || 
                     req.headers.get("x-real-ip") || 
                     "unknown";
    
    if (isRateLimited(clientIp)) {
      console.warn(`Rate limit exceeded for IP: ${clientIp}`);
      return new Response(
        JSON.stringify({ error: "অনুগ্রহ করে পরে আবার চেষ্টা করুন। আপনি অনেক বার অনুরোধ পাঠিয়েছেন।" }),
        {
          status: 429,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    const { name, email, subject, message }: ContactEmailRequest = await req.json();

    // Validate input with length checks
    const validation = validateInput(name, email, subject, message);
    if (!validation.valid) {
      console.error("Validation failed:", validation.error);
      return new Response(
        JSON.stringify({ error: validation.error }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Sanitize inputs for HTML email
    const safeName = sanitizeForHtml(name.trim());
    const safeEmail = email.trim().toLowerCase();
    const safeSubject = sanitizeForHtml(subject.trim());
    const safeMessage = sanitizeForHtml(message.trim());

    console.log(`Processing contact form from: ${safeEmail} (IP: ${clientIp})`);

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

    // Send email to admin (using sanitized values)
    const adminEmailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #6366f1; border-bottom: 2px solid #6366f1; padding-bottom: 10px;">
          নতুন যোগাযোগ বার্তা
        </h2>
        
        <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 10px 0;"><strong>নাম:</strong> ${safeName}</p>
          <p style="margin: 10px 0;"><strong>ইমেইল:</strong> ${safeEmail}</p>
          <p style="margin: 10px 0;"><strong>বিষয়:</strong> ${safeSubject}</p>
        </div>
        
        <div style="background: #fff; border: 1px solid #e5e7eb; padding: 20px; border-radius: 8px;">
          <h3 style="color: #374151; margin-top: 0;">বার্তা:</h3>
          <p style="color: #4b5563; line-height: 1.6;">${safeMessage.replace(/\n/g, '<br>')}</p>
        </div>
        
        <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #6b7280; font-size: 12px;">
          <p>এই ইমেইলটি Bio Caption বাংলা ওয়েবসাইট থেকে পাঠানো হয়েছে।</p>
        </div>
      </div>
    `;

    await sendEmail([contactEmail], `নতুন যোগাযোগ বার্তা: ${safeSubject}`, adminEmailHtml);
    console.log("Email sent successfully to admin");

    // Send confirmation email to user (using sanitized values)
    const userEmailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #6366f1;">ধন্যবাদ, ${safeName}!</h2>
        
        <p style="color: #4b5563; line-height: 1.6;">
          আপনার বার্তা সফলভাবে পাঠানো হয়েছে। আমরা যত দ্রুত সম্ভব আপনার সাথে যোগাযোগ করব।
        </p>
        
        <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="color: #374151; margin-top: 0;">আপনার বার্তার সারসংক্ষেপ:</h3>
          <p style="margin: 10px 0;"><strong>বিষয়:</strong> ${safeSubject}</p>
          <p style="margin: 10px 0;"><strong>বার্তা:</strong></p>
          <p style="color: #4b5563;">${safeMessage.replace(/\n/g, '<br>')}</p>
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

    await sendEmail([safeEmail], "আপনার বার্তা পেয়েছি! - Bio Caption বাংলা", userEmailHtml);
    console.log("Confirmation email sent to user:", safeEmail);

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

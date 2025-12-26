import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Simple in-memory rate limiting (per instance)
// Format: { "ip:postId": timestamp }
const viewTracker = new Map<string, number>();
const VIEW_COOLDOWN_MS = 60 * 60 * 1000; // 1 hour cooldown per IP per post

// Clean old entries periodically
const cleanOldEntries = () => {
  const now = Date.now();
  for (const [key, timestamp] of viewTracker.entries()) {
    if (now - timestamp > VIEW_COOLDOWN_MS) {
      viewTracker.delete(key);
    }
  }
};

// UUID validation regex
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Only allow POST method
    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ error: 'Method not allowed' }),
        { 
          status: 405, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { postId } = await req.json();

    // Validate postId format (UUID)
    if (!postId || typeof postId !== 'string' || !UUID_REGEX.test(postId)) {
      return new Response(
        JSON.stringify({ error: 'Invalid post ID format' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Get client IP for rate limiting
    const clientIP = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 
                     req.headers.get('cf-connecting-ip') || 
                     req.headers.get('x-real-ip') || 
                     'unknown';
    
    const rateKey = `${clientIP}:${postId}`;
    const now = Date.now();
    
    // Clean old entries occasionally
    if (Math.random() < 0.1) {
      cleanOldEntries();
    }

    // Check rate limit
    const lastView = viewTracker.get(rateKey);
    if (lastView && (now - lastView) < VIEW_COOLDOWN_MS) {
      const remainingSeconds = Math.ceil((VIEW_COOLDOWN_MS - (now - lastView)) / 1000);
      console.log(`Rate limited: ${rateKey}, remaining: ${remainingSeconds}s`);
      return new Response(
        JSON.stringify({ 
          success: false, 
          message: 'View already counted',
          cooldownRemaining: remainingSeconds 
        }),
        { 
          status: 200, // Return 200 to not break client-side
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Get current view count
    const { data: post, error: fetchError } = await supabase
      .from('posts')
      .select('view_count')
      .eq('id', postId)
      .maybeSingle();

    if (fetchError) {
      console.error('Error fetching post:', fetchError);
      throw fetchError;
    }

    if (!post) {
      return new Response(
        JSON.stringify({ error: 'Post not found' }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Increment view count
    const newViewCount = (post.view_count || 0) + 1;
    
    const { error: updateError } = await supabase
      .from('posts')
      .update({ view_count: newViewCount })
      .eq('id', postId);

    if (updateError) {
      console.error('Error updating view count:', updateError);
      throw updateError;
    }

    // Record this view for rate limiting
    viewTracker.set(rateKey, now);

    console.log(`View count incremented for post ${postId}: ${newViewCount} (IP: ${clientIP})`);

    return new Response(
      JSON.stringify({ success: true, viewCount: newViewCount }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

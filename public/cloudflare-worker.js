/**
 * Cloudflare Worker for Bio Caption Bangla
 * 
 * এই worker bot/crawler request গুলো ধরে prerender edge function এ পাঠায়
 * যাতে Facebook, Twitter, Google ইত্যাদি সঠিক meta tags দেখতে পায়
 * 
 * SETUP INSTRUCTIONS:
 * 
 * 1. Cloudflare Dashboard এ যান: https://dash.cloudflare.com/
 * 2. আপনার domain সিলেক্ট করুন
 * 3. Workers Routes এ যান
 * 4. "Create Route" ক্লিক করুন
 * 5. Route: biocaptionbangla.com/*
 * 6. Worker: এই কোড দিয়ে একটি worker তৈরি করুন
 * 7. Save করুন
 * 
 * অথবা Cloudflare Workers Dashboard থেকে:
 * 1. https://workers.cloudflare.com/ এ যান
 * 2. "Create a Service" ক্লিক করুন
 * 3. নিচের কোড পেস্ট করুন
 * 4. Deploy করুন
 * 5. আপনার domain এর জন্য Route সেট করুন
 */

// Bot patterns - এই user-agent গুলো bot হিসেবে চিনবে
const botPatterns = [
  'googlebot',
  'bingbot',
  'slurp',
  'duckduckbot',
  'baiduspider',
  'yandexbot',
  'sogou',
  'exabot',
  'facebot',
  'facebookexternalhit',
  'twitterbot',
  'rogerbot',
  'linkedinbot',
  'embedly',
  'quora link preview',
  'showyoubot',
  'outbrain',
  'pinterest',
  'slackbot',
  'vkshare',
  'w3c_validator',
  'whatsapp',
  'telegram',
  'discord',
  'applebot',
  'ia_archiver',
  'mj12bot',
  'semrushbot',
  'ahrefsbot',
  'dotbot',
  'petalbot',
  'chrome-lighthouse'
];

// Prerenderable paths - শুধু এই paths গুলো prerender হবে
const prerenderPaths = [
  '/blog/',  // Blog posts
  '/bio/',   // Platform bio pages
];

// Static paths that should also be prerendered for bots
const staticPrerenderPaths = [
  '/blog',
  '/about',
  '/contact',
  '/privacy-policy',
  '/disclaimer',
  '/image-generator',
  '/'
];

// Edge function URL
const PRERENDER_URL = 'https://gdgughttpsetlqplqmnn.supabase.co/functions/v1/prerender';

/**
 * Check if the user agent is a bot
 */
function isBot(userAgent) {
  if (!userAgent) return false;
  const ua = userAgent.toLowerCase();
  return botPatterns.some(bot => ua.includes(bot));
}

/**
 * Check if the path should be prerendered
 */
function shouldPrerender(pathname) {
  // Check dynamic paths (like /blog/:slug)
  if (prerenderPaths.some(p => pathname.startsWith(p))) {
    return true;
  }
  // Check static paths
  if (staticPrerenderPaths.includes(pathname)) {
    return true;
  }
  return false;
}

/**
 * Main request handler
 */
async function handleRequest(request) {
  const url = new URL(request.url);
  const userAgent = request.headers.get('user-agent') || '';
  const pathname = url.pathname;

  // Skip static files (CSS, JS, images, fonts, etc.)
  const staticExtensions = ['.js', '.css', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.ico', '.woff', '.woff2', '.ttf', '.eot', '.map', '.json'];
  if (staticExtensions.some(ext => pathname.endsWith(ext))) {
    return fetch(request);
  }

  // Check if it's a bot and path should be prerendered
  if (isBot(userAgent) && shouldPrerender(pathname)) {
    try {
      // Call the prerender edge function
      const prerenderUrl = `${PRERENDER_URL}?path=${encodeURIComponent(pathname)}`;
      
      const response = await fetch(prerenderUrl, {
        method: 'GET',
        headers: {
          'User-Agent': userAgent,
          'Accept': 'text/html',
        },
      });

      if (response.ok) {
        const html = await response.text();
        return new Response(html, {
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'public, max-age=3600',
            'X-Prerendered': 'true',
          },
        });
      }
    } catch (error) {
      console.error('Prerender error:', error);
    }
  }

  // For non-bot requests or if prerender fails, pass through to origin
  return fetch(request);
}

// Export for Cloudflare Workers
addEventListener('fetch', event => {
  event.respondWith(handleRequest(event.request));
});

// For ES module format (Cloudflare Workers)
export default {
  async fetch(request, env, ctx) {
    return handleRequest(request);
  },
};

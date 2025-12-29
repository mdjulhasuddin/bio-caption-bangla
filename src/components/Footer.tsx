import React, { forwardRef, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Sparkles, Facebook, Instagram, Twitter, Youtube, Linkedin, Heart, Mail, MapPin, Phone, ArrowRight, Send, Loader2, CheckCircle } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { useSiteSettingsMap } from "@/hooks/useSiteSettings";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface QuickLink {
  id: string;
  to: string;
  label: string;
  icon: string;
}

interface FooterPlatform {
  id: string;
  label: string;
  href: string;
  icon: string;
  gradient: string;
}

const defaultQuickLinks: QuickLink[] = [
  { id: "1", to: "/", label: "হোম", icon: "🏠" },
  { id: "2", to: "/blog", label: "ব্লগ", icon: "📝" },
  { id: "3", to: "/about", label: "আমাদের সম্পর্কে", icon: "ℹ️" },
  { id: "4", to: "/contact", label: "যোগাযোগ", icon: "💬" },
  { id: "5", to: "/privacy-policy", label: "গোপনীয়তা নীতি", icon: "🔒" },
  { id: "6", to: "/disclaimer", label: "দাবিত্যাগ", icon: "⚠️" },
];

const defaultPlatforms: FooterPlatform[] = [
  { id: "1", label: "Facebook", href: "#", icon: "facebook", gradient: "from-blue-500 to-blue-600" },
  { id: "2", label: "Instagram", href: "#", icon: "instagram", gradient: "from-pink-500 to-purple-500" },
  { id: "3", label: "Twitter", href: "#", icon: "twitter", gradient: "from-sky-400 to-sky-500" },
  { id: "4", label: "YouTube", href: "#", icon: "youtube", gradient: "from-red-500 to-red-600" },
];

const getPlatformIcon = (iconName: string) => {
  const icons: Record<string, React.ReactNode> = {
    facebook: <Facebook className="w-4 h-4" />,
    instagram: <Instagram className="w-4 h-4" />,
    twitter: <Twitter className="w-4 h-4" />,
    youtube: <Youtube className="w-4 h-4" />,
    linkedin: <Linkedin className="w-4 h-4" />,
  };
  return icons[iconName] || <Sparkles className="w-4 h-4" />;
};

const Footer = forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>((props, ref) => {
  const { settings, isLoading } = useSiteSettingsMap();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [subscribing, setSubscribing] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  
  // Get settings with defaults
  const siteName = settings.site_name || "Bio Caption Bangla";
  const siteLogo = settings.site_logo;
  const siteTagline = settings.site_tagline || "বাংলায় সোশ্যাল মিডিয়া বায়ো ও ক্যাপশন তৈরির সেরা প্ল্যাটফর্ম।";
  const footerEmail = settings.footer_email || "contact@biocaptionbangla.com";
  const footerPhone = settings.footer_phone || "+880 1700-000000";
  const footerAddress = settings.footer_address || "ঢাকা, বাংলাদেশ";
  const footerCopyright = settings.footer_copyright || `© ${new Date().getFullYear()} ${siteName}. সর্বস্বত্ব সংরক্ষিত।`;
  
  // Newsletter settings
  const newsletterTitle = settings.newsletter_title || "আমাদের নিউজলেটারে সাবস্ক্রাইব করুন";
  const newsletterDescription = settings.newsletter_description || "সর্বশেষ বায়ো ও ক্যাপশন আইডিয়া সরাসরি আপনার ইনবক্সে পান";
  
  // Social links
  const socialFacebook = settings.social_facebook;
  const socialTwitter = settings.social_twitter;
  const socialInstagram = settings.social_instagram;
  const socialYoutube = settings.social_youtube;
  const socialLinkedin = settings.social_linkedin;
  
  // Parse quick links and platforms from settings
  const quickLinks = useMemo<QuickLink[]>(() => {
    try {
      if (settings.footer_quick_links) {
        const parsed = JSON.parse(settings.footer_quick_links);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error('Error parsing quick links:', e);
    }
    return defaultQuickLinks;
  }, [settings.footer_quick_links]);

  const footerPlatforms = useMemo<FooterPlatform[]>(() => {
    try {
      if (settings.footer_platforms) {
        const parsed = JSON.parse(settings.footer_platforms);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error('Error parsing platforms:', e);
    }
    return defaultPlatforms;
  }, [settings.footer_platforms]);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email.trim()) {
      toast({
        title: "ইমেইল দিন",
        description: "অনুগ্রহ করে আপনার ইমেইল ঠিকানা দিন",
        variant: "destructive",
      });
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast({
        title: "সঠিক ইমেইল দিন",
        description: "অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা দিন",
        variant: "destructive",
      });
      return;
    }

    setSubscribing(true);

    try {
      const { error } = await supabase
        .from("newsletter_subscribers")
        .insert([{ email: email.trim().toLowerCase() }]);

      if (error) {
        if (error.code === "23505") {
          toast({
            title: "ইতিমধ্যে সাবস্ক্রাইব করা আছে",
            description: "এই ইমেইল দিয়ে আগেই সাবস্ক্রাইব করা হয়েছে",
          });
        } else {
          throw error;
        }
      } else {
        setSubscribed(true);
        setEmail("");
        toast({
          title: "সাবস্ক্রিপশন সফল! 🎉",
          description: "নিউজলেটারে সাবস্ক্রাইব করার জন্য ধন্যবাদ",
        });
        
        // Reset success state after 5 seconds
        setTimeout(() => setSubscribed(false), 5000);
      }
    } catch (error) {
      console.error("Error subscribing:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "সাবস্ক্রাইব করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।",
        variant: "destructive",
      });
    } finally {
      setSubscribing(false);
    }
  };
  
  return (
    <footer ref={ref} className="relative overflow-hidden" {...props}>
      {/* Gradient Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-accent/10 dark:from-primary/20 dark:via-background dark:to-accent/20" />
      
      {/* Decorative Elements */}
      <div className="absolute top-0 left-0 w-72 h-72 bg-primary/20 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-accent/20 rounded-full blur-3xl translate-x-1/3 translate-y-1/3" />
      
      <div className="relative z-10">
        {/* Newsletter Section */}
        <div className="border-b border-border/50">
          <div className="container mx-auto px-3 sm:px-4 py-10 sm:py-12 md:py-16">
            <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl shadow-2xl" style={{
              background: 'linear-gradient(135deg, hsl(168, 65%, 32%) 0%, hsl(175, 60%, 28%) 40%, hsl(158, 55%, 35%) 70%, hsl(145, 50%, 38%) 100%)'
            }}>
              {/* Decorative Background Elements */}
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute top-0 right-0 w-48 sm:w-64 md:w-80 h-48 sm:h-64 md:h-80 bg-emerald-400/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
                <div className="absolute bottom-0 left-0 w-40 sm:w-52 md:w-64 h-40 sm:h-52 md:h-64 bg-teal-300/25 rounded-full blur-3xl translate-y-1/2 -translate-x-1/4" />
                <div className="absolute top-1/2 left-1/2 w-60 sm:w-80 md:w-96 h-60 sm:h-80 md:h-96 bg-white/5 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
                <div className="absolute bottom-0 right-1/4 w-32 sm:w-48 h-32 sm:h-48 bg-cyan-400/15 rounded-full blur-2xl" />
              </div>
              
              {/* Grid Pattern Overlay */}
              <div className="absolute inset-0 opacity-10 pointer-events-none" style={{
                backgroundImage: `radial-gradient(circle at 1px 1px, rgba(255,255,255,0.3) 1px, transparent 0)`,
                backgroundSize: '20px 20px'
              }} />
              
              <div className="relative z-10 p-5 sm:p-8 md:p-12 lg:p-16">
                <div className="flex flex-col items-center text-center gap-6 sm:gap-8">
                  {/* Text Content */}
                  <div className="max-w-2xl">
                    <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 mb-4 sm:mb-6">
                      <Mail className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary-foreground" />
                      <span className="text-xs sm:text-sm font-medium text-primary-foreground/90 font-bengali-serif tracking-wide">নিউজলেটার</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-primary-foreground font-bengali-serif mb-3 sm:mb-4 leading-snug sm:leading-tight">
                      {newsletterTitle}
                    </h3>
                    <p className="text-primary-foreground/80 font-bengali-modern text-sm sm:text-base md:text-lg leading-relaxed">
                      {newsletterDescription}
                    </p>
                  </div>
                  
                  {/* Subscribe Form */}
                  <div className="w-full max-w-md lg:max-w-lg">
                    <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-3 w-full">
                      <div className="relative flex-1">
                        {/* Animated Radiation/Glow Effect - Right Side */}
                        <div className="absolute -right-3 sm:-right-4 top-1/2 -translate-y-1/2 w-20 h-20 sm:w-28 sm:h-28 z-0 pointer-events-none">
                          {/* Outer glow ring - Golden */}
                          <div 
                            className="absolute inset-0 rounded-full opacity-70"
                            style={{
                              background: 'radial-gradient(circle, rgba(255,255,255,0.9) 0%, rgba(251,191,36,0.7) 30%, rgba(245,158,11,0.5) 50%, transparent 70%)',
                              animation: 'pulse 2s ease-in-out infinite'
                            }}
                          />
                          {/* Middle glow ring - Amber */}
                          <div 
                            className="absolute inset-2 sm:inset-3 rounded-full opacity-80"
                            style={{
                              background: 'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(252,211,77,0.8) 40%, transparent 70%)',
                              animation: 'pulse 2s ease-in-out infinite 0.3s'
                            }}
                          />
                          {/* Inner bright core - Yellow */}
                          <div 
                            className="absolute inset-4 sm:inset-6 rounded-full"
                            style={{
                              background: 'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(254,240,138,0.9) 50%, transparent 80%)',
                              animation: 'pulse 2s ease-in-out infinite 0.6s'
                            }}
                          />
                          {/* Sparkle effect - Golden */}
                          <div 
                            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 sm:w-4 sm:h-4 bg-white rounded-full shadow-lg"
                            style={{
                              boxShadow: '0 0 20px 8px rgba(255,255,255,0.9), 0 0 40px 15px rgba(251,191,36,0.6), 0 0 60px 20px rgba(245,158,11,0.3)',
                              animation: 'ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite'
                            }}
                          />
                        </div>
                        
                        {/* Email Icon */}
                        <Mail className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-4 sm:w-5 h-4 sm:h-5 text-white/70 z-20" />
                        
                        {/* Input Field */}
                        <Input 
                          type="email" 
                          placeholder="আপনার ইমেইল দিন" 
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          disabled={subscribing || subscribed}
                          className="pl-10 sm:pl-12 pr-14 sm:pr-20 h-12 sm:h-14 bg-white/20 backdrop-blur-md border-2 border-white/30 text-white placeholder:text-white/60 rounded-xl text-sm sm:text-base font-bengali focus:bg-white/25 focus:border-white/50 focus:ring-2 focus:ring-white/30 transition-all w-full relative z-10 shadow-lg"
                        />
                      </div>
                      <Button 
                        type="submit" 
                        size="lg" 
                        className="h-12 sm:h-14 px-6 sm:px-8 bg-white text-primary hover:bg-white/90 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300 gap-2 group w-full sm:w-auto"
                        disabled={subscribing || subscribed}
                      >
                        {subscribing ? (
                          <Loader2 className="w-4 sm:w-5 h-4 sm:h-5 animate-spin" />
                        ) : subscribed ? (
                          <CheckCircle className="w-4 sm:w-5 h-4 sm:h-5 text-green-600" />
                        ) : (
                          <Send className="w-4 sm:w-5 h-4 sm:h-5 group-hover:translate-x-1 transition-transform" />
                        )}
                        <span className="font-bengali-modern text-sm sm:text-base">
                          {subscribed ? "সাবস্ক্রাইব হয়েছে!" : "সাবস্ক্রাইব করুন"}
                        </span>
                      </Button>
                    </form>
                    
                    {/* Trust Badge */}
                    <p className="text-primary-foreground/60 text-xs sm:text-sm mt-3 sm:mt-4 font-bengali flex items-center justify-center gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                        <span>১০০% ফ্রি</span>
                      </span>
                      <span className="text-primary-foreground/40">•</span>
                      <span>কোনো স্প্যাম নেই</span>
                      <span className="text-primary-foreground/40">•</span>
                      <span>যেকোনো সময় আনসাবস্ক্রাইব</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Footer Content */}
        <div className="container mx-auto px-4 py-12 md:py-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-8">
            {/* Brand Section */}
            <div className="sm:col-span-2 lg:col-span-1">
              <Link to="/" className="inline-flex items-center gap-3 mb-6 group">
                {siteLogo ? (
                  <img src={siteLogo} alt={siteName} className="w-12 h-12 rounded-xl object-contain shadow-lg" />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg group-hover:shadow-primary/30 transition-shadow">
                    <Sparkles className="w-6 h-6 text-primary-foreground" />
                  </div>
                )}
                <div>
                  <span className="text-xl font-bold font-bengali text-foreground block">
                    {siteName.split(' ').slice(0, -1).join(' ') || 'Bio Caption'}
                  </span>
                  <span className="text-sm text-primary font-bengali">
                    {siteName.split(' ').pop() || 'বাংলা'}
                  </span>
                </div>
              </Link>
              <p className="text-muted-foreground mb-6 leading-relaxed font-bengali">
                {siteTagline}. AI-পাওয়ার্ড টেকনোলজি দিয়ে মুহূর্তেই আকর্ষণীয় বায়ো তৈরি করুন।
              </p>
              
              {/* Social Icons */}
              <div className="flex gap-3">
                {socialFacebook && (
                  <a href={socialFacebook} target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 flex items-center justify-center text-white shadow-lg hover:shadow-blue-500/30 transition-all hover:-translate-y-1">
                    <Facebook className="w-5 h-5" />
                  </a>
                )}
                {socialInstagram && (
                  <a href={socialInstagram} target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 via-purple-500 to-orange-500 hover:from-pink-600 hover:via-purple-600 hover:to-orange-600 flex items-center justify-center text-white shadow-lg hover:shadow-pink-500/30 transition-all hover:-translate-y-1">
                    <Instagram className="w-5 h-5" />
                  </a>
                )}
                {socialTwitter && (
                  <a href={socialTwitter} target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-sky-500 hover:from-sky-500 hover:to-sky-600 flex items-center justify-center text-white shadow-lg hover:shadow-sky-500/30 transition-all hover:-translate-y-1">
                    <Twitter className="w-5 h-5" />
                  </a>
                )}
                {socialYoutube && (
                  <a href={socialYoutube} target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 flex items-center justify-center text-white shadow-lg hover:shadow-red-500/30 transition-all hover:-translate-y-1">
                    <Youtube className="w-5 h-5" />
                  </a>
                )}
                {socialLinkedin && (
                  <a href={socialLinkedin} target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 flex items-center justify-center text-white shadow-lg hover:shadow-blue-600/30 transition-all hover:-translate-y-1">
                    <Linkedin className="w-5 h-5" />
                  </a>
                )}
                {/* Show default icons if no social links are set */}
                {!socialFacebook && !socialInstagram && !socialTwitter && !socialYoutube && !socialLinkedin && (
                  <>
                    <a href="#" className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 flex items-center justify-center text-white shadow-lg hover:shadow-blue-500/30 transition-all hover:-translate-y-1">
                      <Facebook className="w-5 h-5" />
                    </a>
                    <a href="#" className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 via-purple-500 to-orange-500 hover:from-pink-600 hover:via-purple-600 hover:to-orange-600 flex items-center justify-center text-white shadow-lg hover:shadow-pink-500/30 transition-all hover:-translate-y-1">
                      <Instagram className="w-5 h-5" />
                    </a>
                    <a href="#" className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-sky-500 hover:from-sky-500 hover:to-sky-600 flex items-center justify-center text-white shadow-lg hover:shadow-sky-500/30 transition-all hover:-translate-y-1">
                      <Twitter className="w-5 h-5" />
                    </a>
                    <a href="#" className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 flex items-center justify-center text-white shadow-lg hover:shadow-red-500/30 transition-all hover:-translate-y-1">
                      <Youtube className="w-5 h-5" />
                    </a>
                  </>
                )}
              </div>
            </div>

            {/* Quick Links */}
            <div className="bg-card/50 backdrop-blur-sm rounded-2xl p-6 border border-border/50 hover:border-primary/30 transition-all duration-300 hover:shadow-lg hover:shadow-primary/5">
              <h4 className="font-bold mb-5 text-lg font-bengali text-foreground flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center">
                  <ArrowRight className="w-4 h-4 text-primary-foreground" />
                </div>
                দ্রুত লিংক
              </h4>
              <ul className="space-y-2">
                {quickLinks.map((link) => (
                  <li key={link.id}>
                    <Link 
                      to={link.to} 
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-primary/10 transition-all duration-200 group font-bengali"
                    >
                      <span className="text-base group-hover:scale-110 transition-transform">{link.icon}</span>
                      <span className="font-medium">{link.label}</span>
                      <ArrowRight className="w-4 h-4 ml-auto opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-primary" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Platforms */}
            <div className="bg-card/50 backdrop-blur-sm rounded-2xl p-6 border border-border/50 hover:border-accent/30 transition-all duration-300 hover:shadow-lg hover:shadow-accent/5">
              <h4 className="font-bold mb-5 text-lg font-bengali text-foreground flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent to-accent/70 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-accent-foreground" />
                </div>
                প্ল্যাটফর্ম
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {footerPlatforms.map((platform) => (
                  <a 
                    key={platform.id}
                    href={platform.href} 
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-background/50 hover:bg-background border border-border/30 hover:border-border transition-all duration-200 group"
                  >
                    <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${platform.gradient} flex items-center justify-center text-white group-hover:scale-110 transition-transform`}>
                      {getPlatformIcon(platform.icon)}
                    </div>
                    <span className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors">{platform.label}</span>
                  </a>
                ))}
              </div>
            </div>

            {/* Contact Info */}
            <div className="bg-card/50 backdrop-blur-sm rounded-2xl p-6 border border-border/50 hover:border-green-500/30 transition-all duration-300 hover:shadow-lg hover:shadow-green-500/5">
              <h4 className="font-bold mb-5 text-lg font-bengali text-foreground flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center">
                  <Phone className="w-4 h-4 text-white" />
                </div>
                যোগাযোগ
              </h4>
              <div className="space-y-3">
                <a href={`mailto:${footerEmail}`} className="flex items-center gap-3 p-3 rounded-xl bg-background/50 hover:bg-background border border-border/30 hover:border-primary/30 transition-all duration-200 group">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center group-hover:from-primary/30 group-hover:to-primary/20 transition-colors">
                    <Mail className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="block text-xs text-muted-foreground/70 font-bengali">ইমেইল</span>
                    <span className="block text-sm font-medium text-foreground truncate">{footerEmail}</span>
                  </div>
                </a>
                <a href={`tel:${footerPhone.replace(/\s/g, '')}`} className="flex items-center gap-3 p-3 rounded-xl bg-background/50 hover:bg-background border border-border/30 hover:border-green-500/30 transition-all duration-200 group">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-500/20 to-green-500/10 flex items-center justify-center group-hover:from-green-500/30 group-hover:to-green-500/20 transition-colors">
                    <Phone className="w-5 h-5 text-green-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="block text-xs text-muted-foreground/70 font-bengali">ফোন</span>
                    <span className="block text-sm font-medium text-foreground">{footerPhone}</span>
                  </div>
                </a>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-background/50 border border-border/30">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent/20 to-accent/10 flex items-center justify-center">
                    <MapPin className="w-5 h-5 text-accent" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="block text-xs text-muted-foreground/70 font-bengali">ঠিকানা</span>
                    <span className="block text-sm font-medium text-foreground font-bengali">{footerAddress}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="relative border-t border-border/30 overflow-hidden">
          {/* Background gradient effect */}
          <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-transparent to-accent/5" />
          
          <div className="container mx-auto px-4 py-8 relative">
            <div className="flex flex-col md:flex-row justify-between items-center gap-6">
              {/* Copyright */}
              <div className="flex items-center gap-3">
                {siteLogo ? (
                  <img src={siteLogo} alt={siteName} className="w-10 h-10 rounded-xl object-contain shadow-soft" />
                ) : (
                  <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-soft">
                    <Sparkles className="w-5 h-5 text-primary-foreground" />
                  </div>
                )}
                <p className="text-muted-foreground text-sm font-bengali">
                  {footerCopyright}
                </p>
              </div>
              
              {/* Made with love */}
              <div className="flex items-center gap-3 px-4 py-2 rounded-full bg-muted/30 border border-border/30 backdrop-blur-sm">
                <span className="text-muted-foreground text-sm font-bengali">Made with</span>
                <div className="relative">
                  <Heart className="w-5 h-5 text-red-500 fill-red-500 animate-pulse" />
                  <div className="absolute inset-0 w-5 h-5 bg-red-500/30 rounded-full blur-md animate-pulse" />
                </div>
                <span className="text-muted-foreground text-sm font-bengali">in</span>
                <span className="font-semibold text-sm bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent font-bengali">
                  Bangladesh 🇧🇩
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
});

Footer.displayName = "Footer";

export default Footer;

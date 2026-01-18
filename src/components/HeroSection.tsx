import { memo, useCallback, useMemo } from "react";
import { Sparkles, Zap, Star, Heart, Rocket, Crown, Users, FileText, Globe, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import FloatingSocialLogos from "./FloatingSocialLogos";
import DeferredRender from "./DeferredRender";
import useLiteMode from "@/hooks/useLiteMode";
import { useCountUp } from "@/hooks/useCountUp";
import { usePublicStats } from "@/hooks/usePublicStats";

interface StatCardProps {
  icon: React.ComponentType<{ className?: string }>;
  value: number;
  suffix?: string;
  label: string;
  delay?: number;
  iconColor?: string;
  isLoading?: boolean;
}

const StatCard = memo(({ 
  icon: Icon, 
  value, 
  suffix = "", 
  label, 
  delay = 0,
  iconColor = "text-primary",
  isLoading = false
}: StatCardProps) => {
  const { count, ref } = useCountUp({ end: value, duration: 2500, delay });

  return (
    <div 
      ref={ref}
      className="group relative flex flex-col items-center p-4 md:p-6 rounded-2xl bg-card/60 backdrop-blur-md border border-border/50 hover:border-primary/40 hover:bg-card/80 transition-all duration-300 hover:scale-105"
    >
      {/* Glow effect on hover - simplified */}
      <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary/5 to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      
      {/* Icon with animation */}
      <div className={`relative mb-3 p-3 rounded-xl bg-gradient-to-br from-primary/10 to-accent/10 ${iconColor}`}>
        <Icon className="w-6 h-6 md:w-7 md:h-7 group-hover:scale-110 transition-transform duration-200" />
      </div>
      
      {/* Counter with gradient */}
      <div className="relative z-10 text-2xl md:text-3xl lg:text-4xl font-bold">
        {isLoading ? (
          <div className="w-16 h-8 bg-muted/50 rounded animate-pulse" />
        ) : (
          <span className="bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent bg-[length:200%_auto] animate-gradient">
            {count.toLocaleString('bn-BD')}{suffix}
          </span>
        )}
      </div>
      
      {/* Label */}
      <span className="relative z-10 text-xs md:text-sm text-muted-foreground font-medium mt-1 font-bengali">
        {label}
      </span>
    </div>
  );
});

StatCard.displayName = "StatCard";

const HeroSection = memo(() => {
  const isLite = useLiteMode();
  const { data: stats, isLoading } = usePublicStats();

  const scrollToGenerator = useCallback(() => {
    document.getElementById("generator")?.scrollIntoView({
      behavior: "smooth",
    });
  }, []);

  // Memoize stats data
  const statsData = useMemo(() => [
    { 
      icon: Users, 
      value: stats?.total_users || 0, 
      suffix: "+", 
      label: "সক্রিয় ব্যবহারকারী", 
      delay: 0, 
      iconColor: "text-blue-500" 
    },
    { 
      icon: FileText, 
      value: stats?.total_bios_generated || 0, 
      suffix: "+", 
      label: "জেনারেটেড বায়ো", 
      delay: 200, 
      iconColor: "text-green-500" 
    },
    { 
      icon: Globe, 
      value: stats?.total_platforms || 16, 
      suffix: "", 
      label: "সাপোর্টেড প্ল্যাটফর্ম", 
      delay: 400, 
      iconColor: "text-purple-500" 
    },
    { 
      icon: TrendingUp, 
      value: stats?.total_published_statuses || 0, 
      suffix: "+", 
      label: "পাবলিশড স্ট্যাটাস", 
      delay: 600, 
      iconColor: "text-orange-500" 
    },
  ], [stats]);

  return (
    <section className="relative min-h-[85vh] flex items-center justify-center gradient-hero overflow-hidden pt-24 pb-12">
      {/* In Lite mode: keep above-the-fold DOM minimal for better LCP/INP */}
      {isLite ? (
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-gradient-to-br from-primary/25 to-accent/15 blur-3xl" />
          <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-gradient-to-tr from-accent/20 to-primary/10 blur-3xl" />
        </div>
      ) : (
        <DeferredRender strategy="idle" idleTimeoutMs={900}>
          <>
            {/* Floating Social Media Logos */}
            <FloatingSocialLogos />

            {/* Animated Background Particles */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              {/* Floating orbs with different animations */}
              <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-gradient-to-br from-primary/30 to-accent/20 blur-3xl animate-float" />
              <div
                className="absolute -bottom-20 -left-20 w-72 h-72 rounded-full bg-gradient-to-tr from-accent/25 to-primary/15 blur-3xl animate-float"
                style={{ animationDelay: "2s" }}
              />
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-gradient-radial from-primary/10 to-transparent blur-3xl animate-pulse-soft" />

              {/* Moving gradient rings */}
              <div
                className="absolute top-1/4 right-1/4 w-32 h-32 rounded-full border border-primary/20 animate-spin"
                style={{ animationDuration: "20s" }}
              />
              <div
                className="absolute bottom-1/4 left-1/4 w-48 h-48 rounded-full border border-accent/15 animate-spin"
                style={{ animationDuration: "25s", animationDirection: "reverse" }}
              />

              {/* Floating decorative icons */}
              <div className="absolute top-16 left-[10%] animate-bounce" style={{ animationDuration: "3s" }}>
                <Star className="w-6 h-6 text-yellow-400/40 drop-shadow-lg" fill="currentColor" />
              </div>
              <div
                className="absolute top-24 right-[15%] animate-bounce"
                style={{ animationDuration: "2.5s", animationDelay: "0.5s" }}
              >
                <Heart className="w-5 h-5 text-pink-400/40 drop-shadow-lg" fill="currentColor" />
              </div>
              <div className="absolute top-1/3 left-[5%] animate-bounce" style={{ animationDuration: "4s", animationDelay: "1s" }}>
                <Zap className="w-7 h-7 text-primary/30 drop-shadow-lg" fill="currentColor" />
              </div>
              <div className="absolute bottom-1/3 right-[8%] animate-bounce" style={{ animationDuration: "3.5s", animationDelay: "0.8s" }}>
                <Sparkles className="w-6 h-6 text-accent/40 drop-shadow-lg" />
              </div>
              <div className="absolute bottom-24 left-[20%] animate-bounce" style={{ animationDuration: "2.8s", animationDelay: "1.2s" }}>
                <Crown className="w-5 h-5 text-yellow-500/30 drop-shadow-lg" fill="currentColor" />
              </div>
              <div className="absolute top-1/2 right-[12%] animate-bounce" style={{ animationDuration: "3.2s", animationDelay: "0.3s" }}>
                <Rocket className="w-6 h-6 text-primary/25 drop-shadow-lg rotate-45" />
              </div>

              {/* Shimmer lines */}
              <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent animate-shimmer" />
              <div
                className="absolute bottom-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-accent/30 to-transparent animate-shimmer"
                style={{ animationDelay: "1s" }}
              />
            </div>
          </>
        </DeferredRender>
      )}

      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-5xl mx-auto text-center">
          {/* Badge */}
          <div
            className={cn(
              "inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-primary/15 via-accent/10 to-primary/15 border border-primary/25 mb-8 backdrop-blur-sm shadow-lg shadow-primary/10 hover:shadow-primary/20 transition-all duration-300 cursor-default",
              !isLite && "animate-fade-up hover:scale-105"
            )}
          >
            <div className="relative">
              <Sparkles className={cn("w-4 h-4 text-primary", !isLite && "animate-pulse")} />
              {!isLite && (
                <div
                  className="absolute inset-0 w-4 h-4 bg-primary/30 rounded-full blur-md animate-ping"
                  style={{ animationDuration: "2s" }}
                />
              )}
            </div>
            <span className="text-sm font-medium bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent font-bengali">
              বাংলা বায়ো ক্যাপশন জেনারেটর
            </span>
            {!isLite && <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse shadow-lg shadow-green-400/50" />}
          </div>

          {/* Main heading */}
          <div className={cn(!isLite && "animate-fade-up", "mb-8")} style={!isLite ? { animationDelay: "0.1s" } : undefined}>
            <h1 className="font-bengali leading-tight">
              <span
                className={cn(
                  "block text-lg md:text-xl text-muted-foreground font-medium mb-4",
                  !isLite && "animate-fade-up"
                )}
                style={!isLite ? { animationDelay: "0.15s" } : undefined}
              >
                আপনার সোশ্যাল মিডিয়ার জন্য
              </span>
              <span className="block text-4xl md:text-5xl lg:text-6xl font-bold mb-3 relative">
                <span className={cn(
                  "bg-gradient-to-r from-primary via-accent via-50% to-primary bg-clip-text text-transparent",
                  !isLite && "bg-[length:200%_auto] animate-gradient drop-shadow-sm"
                )}>
                  পারফেক্ট বায়ো, ক্যাপশন, স্ট্যাটাস
                </span>
                {/* Underline decoration (disabled in Lite mode) */}
                {!isLite && (
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-3/4 h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent rounded-full animate-pulse" />
                )}
              </span>
              <span
                className={cn(
                  "block text-2xl md:text-3xl lg:text-4xl font-bold text-foreground mt-2",
                  !isLite && "animate-fade-up"
                )}
                style={!isLite ? { animationDelay: "0.25s" } : undefined}
              >
                তৈরি করুন
                {!isLite && (
                  <span className="inline-block ml-2 animate-bounce" style={{ animationDuration: "1.5s" }}>
                    ✨
                  </span>
                )}
              </span>
            </h1>
          </div>

          {/* Subheading */}
          <p
            className={cn(
              "text-base md:text-lg text-muted-foreground mb-10 max-w-xl mx-auto leading-relaxed font-bengali",
              !isLite && "animate-fade-up"
            )}
            style={!isLite ? { animationDelay: "0.2s" } : undefined}
          >
            Facebook, Instagram, TikTok সহ আরো{" "}
            <span className="text-primary font-semibold">{stats?.total_platforms || 16}টি</span>{" "}
            প্ল্যাটফর্মের জন্য আকর্ষণীয় বাংলা বায়ো ও ক্যাপশন তৈরি করুন
          </p>

          {/* Enhanced CTA Button */}
          <div className={cn(!isLite && "animate-fade-up")} style={!isLite ? { animationDelay: "0.3s" } : undefined}>
            <button
              onClick={scrollToGenerator}
              className={cn(
                "group relative inline-flex items-center gap-3 px-8 py-4 text-lg font-bold font-bengali text-white rounded-full overflow-hidden transition-all duration-500 active:scale-95",
                !isLite && "hover:scale-105 hover:shadow-2xl hover:shadow-emerald-500/40"
              )}
            >
              {/* Base background */}
              <span className="absolute inset-0 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-500" />

              {/* Animated color sweep effect (disabled in Lite mode) */}
              {!isLite && (
                <>
                  <span className="absolute inset-0 bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent animate-color-sweep" />
                  <span
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-emerald-300/50 to-transparent animate-color-sweep"
                    style={{ animationDelay: "1s" }}
                  />
                  <span
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-teal-300/40 to-transparent animate-color-sweep"
                    style={{ animationDelay: "2s" }}
                  />
                </>
              )}

              {/* Border glow */}
              <span className="absolute inset-0 rounded-full border-2 border-white/30 group-hover:border-white/50 transition-colors" />

              {/* Content */}
              <span className="relative z-10 flex items-center gap-3 drop-shadow-md">
                <Sparkles className={cn("w-5 h-5", !isLite && "animate-pulse")} />
                <span>বায়ো তৈরি শুরু করুন</span>
                <Zap className={cn("w-5 h-5", !isLite && "animate-bounce")} style={!isLite ? { animationDuration: "1.5s" } : undefined} />
              </span>
            </button>
          </div>

          {/* Stats Section with Counter Animation - Real Data */}
          <DeferredRender strategy="idle" idleTimeoutMs={1200} fallback={<div className="h-24" />}>
            <div
              className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-6 mt-12 md:mt-16 animate-fade-up"
              style={{ animationDelay: "0.5s" }}
            >
              {statsData.map((stat, index) => (
                <StatCard
                  key={index}
                  icon={stat.icon}
                  value={stat.value}
                  suffix={stat.suffix}
                  label={stat.label}
                  delay={stat.delay}
                  iconColor={stat.iconColor}
                  isLoading={isLoading}
                />
              ))}
            </div>
          </DeferredRender>


          {/* Scroll indicator */}
          {!isLite && (
            <div className="mt-12 animate-bounce hidden md:block" style={{ animationDuration: "2s" }}>
              <div className="w-6 h-10 rounded-full border-2 border-muted-foreground/30 mx-auto flex justify-center pt-2">
                <div className="w-1.5 h-3 bg-muted-foreground/50 rounded-full animate-pulse" />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
});

HeroSection.displayName = "HeroSection";
export default HeroSection;

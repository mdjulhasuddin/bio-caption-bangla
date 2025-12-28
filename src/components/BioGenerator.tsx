import { Link } from "react-router-dom";
import { Sparkles, Star, Loader2 } from "lucide-react";
import { socialIconMap } from "./SocialIcons";
import { usePlatforms } from "@/hooks/usePlatformsAndMoods";

// Platform color mapping based on name
const platformColors: Record<string, string> = {
  facebook: "#1877F2",
  instagram: "#E4405F",
  tiktok: "#000000",
  youtube: "#FF0000",
  whatsapp: "#25D366",
  twitter: "#1DA1F2",
  linkedin: "#0A66C2",
  threads: "#000000",
  snapchat: "#FFFC00",
  pinterest: "#E60023",
  telegram: "#0088CC",
  discord: "#5865F2",
  reddit: "#FF4500",
  tumblr: "#36465D",
  quora: "#B92B27",
  wechat: "#07C160"
};
const BioGenerator = () => {
  const {
    data: platforms = [],
    isLoading
  } = usePlatforms();
  return <section id="generator" className="pt-8 pb-16 relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-secondary/40 via-background to-secondary/30"></div>
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-pulse"></div>
      <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-accent/10 rounded-full blur-3xl animate-pulse" style={{
      animationDelay: '1s'
    }}></div>
      
      <div className="container mx-auto px-4 relative z-10">
        {/* Section Header with Bengali Typography */}
        <div className="text-center mb-10 animate-blur-in">
          {/* Decorative Stars */}
          <div className="flex items-center justify-center gap-4 mb-6">
            <Star className="w-5 h-5 text-accent fill-accent animate-pulse" />
            <div className="h-[2px] w-16 bg-gradient-to-r from-transparent via-primary to-transparent"></div>
            <Sparkles className="w-6 h-6 text-primary animate-float" />
            <div className="h-[2px] w-16 bg-gradient-to-r from-transparent via-primary to-transparent"></div>
            <Star className="w-5 h-5 text-accent fill-accent animate-pulse" style={{
            animationDelay: '0.5s'
          }} />
          </div>
          
          {/* Main Title with Gradient */}
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 leading-tight">
            <span className="bg-gradient-to-r from-primary via-accent to-primary bg-[length:200%_auto] animate-gradient bg-clip-text text-transparent">
              প্ল্যাটফর্ম সিলেক্ট করুন
            </span>
          </h2>
          
          {/* Subtitle */}
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            <span className="relative inline-block">
              ​আপনার পছন্দের সোশ্যাল মিডিয়া প্ল্যাটফর্মের উপর ক্লিক করুন
              <span className="absolute -bottom-2 left-0 right-0 h-[3px] bg-gradient-to-r from-transparent via-primary/40 to-transparent"></span>
            </span>
          </p>
        </div>

        {/* Platform Grid - Simple Cards */}
        {isLoading ? <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div> : platforms.length === 0 ? <div className="text-center py-12">
            <p className="text-muted-foreground">কোনো প্ল্যাটফর্ম পাওয়া যায়নি। অ্যাডমিন প্যানেল থেকে প্ল্যাটফর্ম যোগ করুন।</p>
          </div> : <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 md:gap-6">
            {platforms.map((platform, index) => {
          const IconComponent = socialIconMap[platform.name.toLowerCase()];
          const color = platformColors[platform.name.toLowerCase()] || "#6366F1";
          const animationDuration = 2; // seconds
          const sequentialDelay = index * animationDuration;
          
          return <Link key={platform.id} to={`/bio/${platform.name.toLowerCase()}`} className="group relative flex flex-col items-center justify-center p-4 rounded-xl border-2 border-transparent bg-card hover:bg-secondary/50 transition-all duration-300 hover:shadow-lg hover:-translate-y-2 animate-stagger overflow-hidden before:absolute before:inset-0 before:rounded-xl before:p-[2px] before:bg-gradient-to-r before:from-green-400 before:via-emerald-500 before:to-green-400 before:bg-[length:200%_100%] before:animate-border-flow before:-z-10" style={{
            animationDelay: `${index * 50 + 200}ms`
          }}>
                  {/* Sequential Shimmer Effect - Platform Color (lighter) */}
                  <div 
                    className="absolute inset-0 animate-shimmer-sequential"
                    style={{
                      background: `linear-gradient(to right, transparent, ${color}33, transparent)`,
                      animationDelay: `${sequentialDelay}s`,
                      animationDuration: `${animationDuration}s`,
                      animationIterationCount: 1,
                      animationFillMode: "both",
                    }}
                  />
                  
                  {/* Glow effect - Platform Color (lighter) */}
                  <div 
                    className="absolute inset-0 rounded-xl animate-glow-sequential"
                    style={{
                      background: `radial-gradient(circle at center, ${color}26 0%, transparent 70%)`,
                      animationDelay: `${sequentialDelay}s`,
                      animationDuration: `${animationDuration}s`,
                      animationIterationCount: 1,
                      animationFillMode: "both",
                    }}
                  />
                  
                  <div className="relative z-10 w-12 h-12 rounded-full flex items-center justify-center mb-2 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300" style={{
              backgroundColor: `${color}15`
            }}>
                    {platform.icon ? <img src={platform.icon} alt={platform.name} className="w-6 h-6 object-contain transition-transform duration-300" /> : IconComponent ? <IconComponent className="w-6 h-6 transition-transform duration-300" style={{
                color
              }} /> : null}
                  </div>
                  <span className="relative z-10 text-sm font-medium text-foreground group-hover:text-primary transition-colors duration-300 capitalize">{platform.name}</span>
                </Link>;
        })}
          </div>}
      </div>
    </section>;
};
export default BioGenerator;
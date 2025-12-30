import { memo } from "react";
import { Link } from "react-router-dom";
import { Sparkles, Star } from "lucide-react";
import { socialIconMap } from "./SocialIcons";
import { usePlatforms } from "@/hooks/usePlatformsAndMoods";
import SkeletonCard from "./SkeletonCard";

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

const BioGenerator = memo(() => {
  const { data: platforms = [], isLoading } = usePlatforms();

  return (
    <section id="generator" className="pt-8 pb-16 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-secondary/40 via-background to-secondary/30" />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center mb-10">
          <div className="flex items-center justify-center gap-4 mb-6">
            <Star className="w-5 h-5 text-accent fill-accent" />
            <div className="h-[2px] w-16 bg-gradient-to-r from-transparent via-primary to-transparent" />
            <Sparkles className="w-6 h-6 text-primary" />
            <div className="h-[2px] w-16 bg-gradient-to-r from-transparent via-primary to-transparent" />
            <Star className="w-5 h-5 text-accent fill-accent" />
          </div>
          
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 leading-tight">
            <span className="bg-gradient-to-r from-primary via-accent to-primary bg-[length:200%_auto] animate-gradient bg-clip-text text-transparent">
              প্ল্যাটফর্ম সিলেক্ট করুন
            </span>
          </h2>
          
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            আপনার পছন্দের সোশ্যাল মিডিয়া প্ল্যাটফর্মের উপর ক্লিক করুন
          </p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 md:gap-6">
            {[...Array(8)].map((_, i) => (
              <SkeletonCard key={i} variant="platform" />
            ))}
          </div>
        ) : platforms.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">কোনো প্ল্যাটফর্ম পাওয়া যায়নি।</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 md:gap-6">
            {platforms.map((platform) => {
              const IconComponent = socialIconMap[platform.name.toLowerCase()];
              const color = platformColors[platform.name.toLowerCase()] || "#6366F1";

              return (
                <Link
                  key={platform.id}
                  to={`/bio/${platform.name.toLowerCase()}`}
                  className="group relative flex flex-col items-center justify-center p-4 rounded-xl border border-border bg-card hover:bg-secondary/50 transition-all duration-300 hover:shadow-lg hover:-translate-y-1"
                >
                  <div
                    className="relative z-10 w-12 h-12 rounded-full flex items-center justify-center mb-2 group-hover:scale-110 transition-transform duration-200"
                    style={{ backgroundColor: `${color}15` }}
                  >
                    {platform.icon ? (
                      <img src={platform.icon} alt={platform.name} className="w-6 h-6 object-contain" loading="lazy" />
                    ) : IconComponent ? (
                      <IconComponent className="w-6 h-6" style={{ color }} />
                    ) : null}
                  </div>
                  <span className="relative z-10 text-sm font-medium text-foreground group-hover:text-primary transition-colors capitalize">
                    {platform.name}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
});

BioGenerator.displayName = "BioGenerator";
export default BioGenerator;

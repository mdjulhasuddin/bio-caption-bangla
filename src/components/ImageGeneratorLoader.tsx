import { memo } from "react";
import { Sparkles, Wand2, ImageIcon, Palette } from "lucide-react";

interface ImageGeneratorLoaderProps {
  message?: string;
}

const ImageGeneratorLoader = memo(({ message = "AI ইমেজ তৈরি করছে..." }: ImageGeneratorLoaderProps) => {
  return (
    <div className="relative w-full aspect-square rounded-2xl overflow-hidden bg-gradient-to-br from-card via-muted/30 to-card border-2 border-primary/20">
      {/* Animated background */}
      <div className="absolute inset-0">
        {/* Floating orbs */}
        <div className="absolute top-1/4 left-1/4 w-32 h-32 bg-primary/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-40 h-40 bg-accent/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "0.5s" }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-primary/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "1s" }} />
        
        {/* Grid pattern */}
        <div 
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, hsl(var(--primary) / 0.3) 1px, transparent 0)`,
            backgroundSize: '24px 24px'
          }}
        />
      </div>

      {/* Rotating border effect */}
      <div className="absolute inset-4 rounded-xl border-2 border-dashed border-primary/20 animate-[spin_20s_linear_infinite]" />
      <div className="absolute inset-8 rounded-xl border border-dashed border-accent/20 animate-[spin_15s_linear_infinite_reverse]" />

      {/* Center content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 z-10">
        {/* Animated icon container */}
        <div className="relative">
          {/* Outer glow ring */}
          <div className="absolute inset-0 w-28 h-28 rounded-full bg-gradient-to-r from-primary to-accent opacity-20 blur-xl animate-pulse" />
          
          {/* Rotating icons ring */}
          <div className="relative w-28 h-28 animate-[spin_8s_linear_infinite]">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2">
              <div className="w-10 h-10 rounded-xl bg-primary/20 backdrop-blur-sm border border-primary/30 flex items-center justify-center">
                <Wand2 className="w-5 h-5 text-primary" />
              </div>
            </div>
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2">
              <div className="w-10 h-10 rounded-xl bg-accent/20 backdrop-blur-sm border border-accent/30 flex items-center justify-center">
                <Palette className="w-5 h-5 text-accent" />
              </div>
            </div>
            <div className="absolute left-0 top-1/2 -translate-x-1/2 -translate-y-1/2">
              <div className="w-10 h-10 rounded-xl bg-primary/20 backdrop-blur-sm border border-primary/30 flex items-center justify-center">
                <ImageIcon className="w-5 h-5 text-primary" />
              </div>
            </div>
            <div className="absolute right-0 top-1/2 translate-x-1/2 -translate-y-1/2">
              <div className="w-10 h-10 rounded-xl bg-accent/20 backdrop-blur-sm border border-accent/30 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-accent" />
              </div>
            </div>
          </div>

          {/* Center main icon */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/30 animate-pulse">
              <Sparkles className="w-8 h-8 text-primary-foreground" />
            </div>
          </div>
        </div>

        {/* Loading text */}
        <div className="text-center space-y-2">
          <h3 className="text-lg font-semibold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent font-bengali-serif">
            {message}
          </h3>
          <div className="flex items-center justify-center gap-1.5">
            <span className="text-sm text-muted-foreground font-bengali">অপেক্ষা করুন</span>
            <span className="flex gap-1">
              <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: "0s" }} />
              <span className="w-1.5 h-1.5 bg-primary/80 rounded-full animate-bounce" style={{ animationDelay: "0.15s" }} />
              <span className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: "0.3s" }} />
            </span>
          </div>
        </div>

        {/* Progress indicator */}
        <div className="w-48 h-1.5 bg-muted/50 rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-primary via-accent to-primary rounded-full"
            style={{ 
              animation: "loading 2s ease-in-out infinite",
            }} 
          />
        </div>

        {/* Fun facts */}
        <p className="text-xs text-muted-foreground/70 font-bengali max-w-[200px] text-center animate-pulse">
          AI আপনার জন্য একটি সুন্দর ইমেজ তৈরি করছে ✨
        </p>
      </div>

      {/* Corner decorations */}
      <div className="absolute top-4 left-4 w-8 h-8 border-l-2 border-t-2 border-primary/30 rounded-tl-lg" />
      <div className="absolute top-4 right-4 w-8 h-8 border-r-2 border-t-2 border-primary/30 rounded-tr-lg" />
      <div className="absolute bottom-4 left-4 w-8 h-8 border-l-2 border-b-2 border-accent/30 rounded-bl-lg" />
      <div className="absolute bottom-4 right-4 w-8 h-8 border-r-2 border-b-2 border-accent/30 rounded-br-lg" />

      {/* CSS for loading animation */}
      <style>{`
        @keyframes loading {
          0% { width: 0%; margin-left: 0%; }
          50% { width: 60%; margin-left: 20%; }
          100% { width: 0%; margin-left: 100%; }
        }
      `}</style>
    </div>
  );
});

ImageGeneratorLoader.displayName = "ImageGeneratorLoader";
export default ImageGeneratorLoader;

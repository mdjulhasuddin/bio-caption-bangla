import { memo } from "react";
import { Sparkles } from "lucide-react";

const PageLoader = memo(() => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-primary/5 to-accent/10 overflow-hidden">
      {/* Background animated elements */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-primary/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-48 h-48 bg-accent/15 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "0.5s" }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "1s" }} />
      </div>

      <div className="relative flex flex-col items-center gap-6 z-10">
        {/* Animated Logo/Icon */}
        <div className="relative">
          {/* Outer rotating ring */}
          <div className="absolute inset-0 w-20 h-20 rounded-full border-2 border-dashed border-primary/30 animate-[spin_8s_linear_infinite]" />
          
          {/* Middle pulsing ring */}
          <div className="absolute inset-2 w-16 h-16 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 animate-pulse" />
          
          {/* Inner spinning ring */}
          <div className="absolute inset-3 w-14 h-14 rounded-full border-3 border-transparent border-t-primary border-r-primary/50 animate-[spin_1s_linear_infinite]" />
          
          {/* Center icon */}
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/30">
            <Sparkles className="w-8 h-8 text-primary-foreground animate-pulse" />
          </div>
          
          {/* Floating particles */}
          <div className="absolute -top-2 -right-2 w-3 h-3 bg-primary rounded-full animate-bounce" style={{ animationDelay: "0s" }} />
          <div className="absolute -bottom-1 -left-1 w-2 h-2 bg-accent rounded-full animate-bounce" style={{ animationDelay: "0.3s" }} />
          <div className="absolute top-1/2 -right-3 w-2 h-2 bg-primary/70 rounded-full animate-bounce" style={{ animationDelay: "0.6s" }} />
        </div>

        {/* Loading text with animated dots */}
        <div className="flex flex-col items-center gap-2">
          <h3 className="text-lg font-semibold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent font-bengali-serif">
            Bio Caption Bangla
          </h3>
          <div className="flex items-center gap-1.5">
            <span className="text-sm text-muted-foreground font-bengali">
              লোড হচ্ছে
            </span>
            <span className="flex gap-1">
              <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: "0s" }} />
              <span className="w-1.5 h-1.5 bg-primary/80 rounded-full animate-bounce" style={{ animationDelay: "0.15s" }} />
              <span className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: "0.3s" }} />
            </span>
          </div>
        </div>

        {/* Progress bar */}
        <div className="w-48 h-1 bg-muted rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-primary to-accent rounded-full animate-[loading_1.5s_ease-in-out_infinite]" 
               style={{ 
                 animation: "loading 1.5s ease-in-out infinite",
               }} />
        </div>
      </div>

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

PageLoader.displayName = "PageLoader";
export default PageLoader;

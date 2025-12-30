import { memo } from "react";
import { Sparkles, Zap, Heart, Star } from "lucide-react";

const PlatformBioLoader = memo(() => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 flex items-center justify-center relative overflow-hidden">
      {/* Animated background orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary/10 rounded-full blur-3xl animate-pulse delay-1000" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-accent/10 rounded-full blur-3xl animate-pulse delay-500" />
      </div>

      {/* Floating particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(15)].map((_, i) => (
          <div
            key={i}
            className="absolute w-2 h-2 bg-primary/30 rounded-full animate-float"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${i * 0.3}s`,
              animationDuration: `${3 + Math.random() * 4}s`,
            }}
          />
        ))}
      </div>

      {/* Main loader container */}
      <div className="relative z-10 flex flex-col items-center gap-8">
        {/* Animated icon ring */}
        <div className="relative">
          {/* Outer rotating ring */}
          <div className="absolute inset-0 w-32 h-32 border-4 border-dashed border-primary/20 rounded-full animate-[spin_15s_linear_infinite]" />
          
          {/* Inner rotating ring (opposite direction) */}
          <div className="absolute inset-2 w-28 h-28 border-2 border-dotted border-primary/30 rounded-full animate-[spin_10s_linear_infinite_reverse]" />
          
          {/* Center glowing orb */}
          <div className="w-32 h-32 rounded-full bg-gradient-to-br from-primary via-primary/80 to-primary/60 flex items-center justify-center shadow-2xl relative">
            {/* Pulse effect */}
            <div className="absolute inset-0 rounded-full bg-primary/30 animate-ping" />
            <div className="absolute inset-2 rounded-full bg-primary/20 animate-pulse" />
            
            {/* Center icon */}
            <Sparkles className="w-12 h-12 text-primary-foreground animate-pulse z-10" />
          </div>
          
          {/* Orbiting icons */}
          <div className="absolute inset-0 animate-[spin_4s_linear_infinite]">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-pink-500 to-rose-500 flex items-center justify-center shadow-lg">
                <Heart className="w-4 h-4 text-white" />
              </div>
            </div>
          </div>
          
          <div className="absolute inset-0 animate-[spin_4s_linear_infinite]" style={{ animationDelay: '-1.33s' }}>
            <div className="absolute -top-3 left-1/2 -translate-x-1/2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center shadow-lg">
                <Star className="w-4 h-4 text-white" />
              </div>
            </div>
          </div>
          
          <div className="absolute inset-0 animate-[spin_4s_linear_infinite]" style={{ animationDelay: '-2.66s' }}>
            <div className="absolute -top-3 left-1/2 -translate-x-1/2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg">
                <Zap className="w-4 h-4 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Text content */}
        <div className="text-center space-y-4">
          <h2 className="text-2xl font-bold bg-gradient-to-r from-primary via-primary/80 to-primary bg-clip-text text-transparent">
            প্ল্যাটফর্ম লোড হচ্ছে
          </h2>
          
          {/* Animated dots */}
          <div className="flex items-center justify-center gap-2">
            <span className="w-3 h-3 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0ms' }} />
            <span className="w-3 h-3 rounded-full bg-primary/80 animate-bounce" style={{ animationDelay: '150ms' }} />
            <span className="w-3 h-3 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
          
          {/* Subtext */}
          <p className="text-sm text-muted-foreground animate-pulse">
            অসাধারণ বায়ো তৈরির জন্য প্রস্তুত হচ্ছে...
          </p>
        </div>

        {/* Progress bar */}
        <div className="w-64 h-1.5 bg-muted rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-primary via-primary/80 to-primary rounded-full animate-[shimmer_1.5s_ease-in-out_infinite]" 
               style={{ 
                 width: '100%',
                 backgroundSize: '200% 100%',
               }} 
          />
        </div>

        {/* Skeleton preview cards */}
        <div className="flex gap-4 mt-4">
          {[...Array(3)].map((_, i) => (
            <div
              key={i}
              className="w-20 h-20 rounded-xl bg-gradient-to-br from-muted to-muted/50 relative overflow-hidden"
              style={{ animationDelay: `${i * 100}ms` }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-[shimmer_2s_infinite]" 
                   style={{ 
                     backgroundSize: '200% 100%',
                     animationDelay: `${i * 200}ms`
                   }} 
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-8 h-8 rounded-lg bg-primary/10 animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});

PlatformBioLoader.displayName = "PlatformBioLoader";

export default PlatformBioLoader;

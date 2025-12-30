import { memo } from "react";

interface SkeletonCardProps {
  variant?: "post" | "platform" | "stat";
}

const SkeletonCard = memo(({ variant = "post" }: SkeletonCardProps) => {
  if (variant === "platform") {
    return (
      <div className="relative flex flex-col items-center justify-center p-5 rounded-2xl border border-border/50 bg-gradient-to-br from-card to-muted/30 overflow-hidden group">
        {/* Shimmer effect */}
        <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-primary/10 to-transparent" />
        
        {/* Icon placeholder */}
        <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-muted to-muted/50 mb-3 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-accent/5 animate-pulse" />
          <div className="absolute inset-2 rounded-xl border border-primary/10" />
        </div>
        
        {/* Text placeholder */}
        <div className="w-20 h-4 bg-gradient-to-r from-muted to-muted/70 rounded-full" />
        
        {/* Decorative corner */}
        <div className="absolute top-0 right-0 w-8 h-8 bg-gradient-to-bl from-primary/10 to-transparent rounded-bl-2xl" />
      </div>
    );
  }

  if (variant === "stat") {
    return (
      <div className="relative flex flex-col items-center p-5 md:p-7 rounded-2xl bg-gradient-to-br from-card via-card to-muted/20 border border-border/40 overflow-hidden">
        {/* Shimmer effect */}
        <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-primary/10 to-transparent" />
        
        {/* Glowing orb background */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 bg-primary/5 rounded-full blur-2xl animate-pulse" />
        
        {/* Icon placeholder */}
        <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-muted via-muted/80 to-muted/50 mb-4 overflow-hidden shadow-inner">
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-6 h-6 rounded-lg bg-primary/10 animate-pulse" />
          </div>
          <div className="absolute inset-0 border border-primary/5 rounded-2xl" />
        </div>
        
        {/* Number placeholder */}
        <div className="w-24 h-9 bg-gradient-to-r from-muted via-muted/80 to-muted rounded-xl mb-3" />
        
        {/* Label placeholder */}
        <div className="w-28 h-4 bg-gradient-to-r from-muted/70 to-muted/50 rounded-full" />
        
        {/* Decorative elements */}
        <div className="absolute bottom-0 left-0 w-12 h-12 bg-gradient-to-tr from-accent/10 to-transparent rounded-tr-3xl" />
        <div className="absolute top-0 right-0 w-10 h-10 bg-gradient-to-bl from-primary/10 to-transparent rounded-bl-3xl" />
      </div>
    );
  }

  // Default: post variant
  return (
    <div className="relative bg-gradient-to-br from-card to-card/80 rounded-2xl border border-border/50 overflow-hidden shadow-sm">
      {/* Shimmer effect */}
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-primary/5 to-transparent z-10" />
      
      {/* Image placeholder with gradient */}
      <div className="relative h-52 bg-gradient-to-br from-muted via-muted/80 to-muted/60 overflow-hidden">
        {/* Animated gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-card/50 to-transparent" />
        
        {/* Decorative shapes */}
        <div className="absolute top-4 right-4 w-20 h-20 bg-primary/5 rounded-full blur-xl animate-pulse" />
        <div className="absolute bottom-8 left-8 w-16 h-16 bg-accent/5 rounded-full blur-xl animate-pulse" style={{ animationDelay: "0.5s" }} />
        
        {/* Image icon placeholder */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-16 h-16 rounded-2xl bg-muted/50 border border-primary/10 flex items-center justify-center backdrop-blur-sm">
            <div className="w-8 h-8 rounded-lg bg-primary/10" />
          </div>
        </div>
        
        {/* Category badge placeholder */}
        <div className="absolute top-4 left-4 w-20 h-6 bg-background/50 backdrop-blur-sm rounded-full border border-border/30" />
      </div>
      
      {/* Content area */}
      <div className="p-6 space-y-4">
        {/* Title placeholder */}
        <div className="space-y-2">
          <div className="h-6 bg-gradient-to-r from-muted via-muted/80 to-muted/60 rounded-lg w-[85%]" />
          <div className="h-6 bg-gradient-to-r from-muted/80 to-muted/40 rounded-lg w-[60%]" />
        </div>
        
        {/* Excerpt placeholder */}
        <div className="space-y-2 pt-2">
          <div className="h-4 bg-gradient-to-r from-muted/70 to-muted/40 rounded-full w-full" />
          <div className="h-4 bg-gradient-to-r from-muted/60 to-muted/30 rounded-full w-[90%]" />
          <div className="h-4 bg-gradient-to-r from-muted/50 to-muted/20 rounded-full w-[70%]" />
        </div>
        
        {/* Footer */}
        <div className="flex justify-between items-center pt-4 border-t border-border/30">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-muted to-muted/60" />
            <div className="w-24 h-3 bg-muted/60 rounded-full" />
          </div>
          <div className="flex items-center gap-3">
            <div className="w-16 h-3 bg-muted/50 rounded-full" />
            <div className="w-6 h-6 rounded-lg bg-muted/40" />
          </div>
        </div>
      </div>
    </div>
  );
});

SkeletonCard.displayName = "SkeletonCard";
export default SkeletonCard;

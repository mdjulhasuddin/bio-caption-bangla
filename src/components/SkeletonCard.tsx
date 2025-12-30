import { memo } from "react";

interface SkeletonCardProps {
  variant?: "post" | "platform" | "stat";
}

const SkeletonCard = memo(({ variant = "post" }: SkeletonCardProps) => {
  if (variant === "platform") {
    return (
      <div className="flex flex-col items-center justify-center p-4 rounded-xl border border-border bg-card animate-pulse">
        <div className="w-12 h-12 rounded-full bg-muted mb-2" />
        <div className="w-16 h-4 bg-muted rounded" />
      </div>
    );
  }

  if (variant === "stat") {
    return (
      <div className="flex flex-col items-center p-4 md:p-6 rounded-2xl bg-card/60 border border-border/50 animate-pulse">
        <div className="w-12 h-12 rounded-xl bg-muted mb-3" />
        <div className="w-20 h-8 bg-muted rounded mb-2" />
        <div className="w-24 h-4 bg-muted rounded" />
      </div>
    );
  }

  // Default: post variant
  return (
    <div className="bg-card rounded-2xl border border-border overflow-hidden animate-pulse">
      <div className="h-52 bg-muted" />
      <div className="p-6 space-y-4">
        <div className="h-6 bg-muted rounded w-3/4" />
        <div className="h-4 bg-muted rounded w-full" />
        <div className="h-4 bg-muted rounded w-2/3" />
        <div className="flex justify-between items-center pt-4 border-t border-border/50">
          <div className="h-3 w-24 bg-muted rounded" />
          <div className="h-3 w-16 bg-muted rounded" />
        </div>
      </div>
    </div>
  );
});

SkeletonCard.displayName = "SkeletonCard";
export default SkeletonCard;

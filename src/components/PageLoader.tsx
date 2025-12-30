import { memo } from "react";

const PageLoader = memo(() => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        {/* Animated loading spinner */}
        <div className="relative w-12 h-12">
          <div className="absolute inset-0 rounded-full border-4 border-muted" />
          <div className="absolute inset-0 rounded-full border-4 border-t-primary animate-spin" />
        </div>
        <p className="text-sm text-muted-foreground font-bengali animate-pulse">
          লোড হচ্ছে...
        </p>
      </div>
    </div>
  );
});

PageLoader.displayName = "PageLoader";
export default PageLoader;

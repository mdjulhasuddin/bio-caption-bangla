import { memo } from "react";

const BlogPostSkeleton = memo(() => {
  return (
    <div className="container mx-auto px-3 sm:px-4 lg:px-6 py-6 sm:py-8 lg:py-12 max-w-4xl animate-pulse">
      {/* Back Button Skeleton */}
      <div className="flex items-center gap-2 mb-4 sm:mb-6 lg:mb-8">
        <div className="w-4 h-4 bg-muted rounded" />
        <div className="w-24 h-4 bg-muted rounded-full" />
      </div>

      {/* Featured Image Skeleton */}
      <div className="relative mb-6 sm:mb-8 lg:mb-10 rounded-xl sm:rounded-2xl overflow-hidden">
        <div className="aspect-video sm:aspect-[16/9] lg:aspect-[2/1] bg-gradient-to-br from-muted via-muted/80 to-muted/60">
          {/* Shimmer effect */}
          <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-primary/5 to-transparent" />
          
          {/* Decorative elements */}
          <div className="absolute top-1/4 left-1/4 w-32 h-32 bg-primary/5 rounded-full blur-2xl" />
          <div className="absolute bottom-1/4 right-1/4 w-24 h-24 bg-accent/5 rounded-full blur-2xl" />
          
          {/* Centered icon placeholder */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-20 h-20 rounded-2xl bg-background/30 backdrop-blur-sm border border-border/20 flex items-center justify-center">
              <div className="w-10 h-10 rounded-xl bg-primary/10" />
            </div>
          </div>
        </div>
      </div>

      {/* Post Header Skeleton */}
      <div className="mb-6 sm:mb-8 lg:mb-10 space-y-4">
        {/* Category Badge */}
        <div className="w-24 h-6 bg-gradient-to-r from-primary/20 to-primary/10 rounded-full" />

        {/* Title */}
        <div className="space-y-3">
          <div className="h-8 sm:h-10 lg:h-12 bg-gradient-to-r from-muted via-muted/80 to-muted/60 rounded-xl w-[95%]" />
          <div className="h-8 sm:h-10 lg:h-12 bg-gradient-to-r from-muted/80 to-muted/40 rounded-xl w-[75%]" />
        </div>

        {/* Meta Info */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {[1, 2, 3].map((i) => (
            <div 
              key={i} 
              className="flex items-center gap-1.5 bg-secondary/50 px-3 py-1.5 rounded-full"
            >
              <div className="w-4 h-4 bg-primary/20 rounded" />
              <div className="w-16 h-3 bg-muted rounded-full" />
            </div>
          ))}
          {/* Bookmark Button Skeleton */}
          <div className="w-10 h-10 bg-muted/50 rounded-full" />
        </div>
      </div>

      {/* Table of Contents Skeleton */}
      <div className="mb-6 sm:mb-8 p-4 sm:p-6 rounded-xl border border-border/50 bg-card/50">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-5 h-5 bg-primary/20 rounded" />
          <div className="w-32 h-5 bg-muted rounded-full" />
        </div>
        <div className="space-y-3 pl-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-2">
              <div className="w-2 h-2 bg-primary/30 rounded-full" />
              <div 
                className="h-4 bg-gradient-to-r from-muted/70 to-muted/40 rounded-full"
                style={{ width: `${60 + Math.random() * 30}%` }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Content Skeleton */}
      <div className="space-y-6">
        {/* Paragraph 1 */}
        <div className="space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <div 
              key={i} 
              className="h-4 bg-gradient-to-r from-muted/60 to-muted/30 rounded-full"
              style={{ width: `${85 + Math.random() * 15}%` }}
            />
          ))}
        </div>

        {/* Heading */}
        <div className="h-7 bg-gradient-to-r from-muted via-muted/80 to-muted/60 rounded-lg w-[60%] mt-8" />

        {/* Paragraph 2 */}
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div 
              key={i} 
              className="h-4 bg-gradient-to-r from-muted/60 to-muted/30 rounded-full"
              style={{ width: `${80 + Math.random() * 20}%` }}
            />
          ))}
        </div>

        {/* Quote Block Skeleton */}
        <div className="border-l-4 border-primary/30 pl-4 py-2 my-6">
          <div className="space-y-2">
            <div className="h-5 bg-gradient-to-r from-primary/15 to-primary/5 rounded-full w-[90%]" />
            <div className="h-5 bg-gradient-to-r from-primary/10 to-transparent rounded-full w-[75%]" />
          </div>
        </div>

        {/* Paragraph 3 */}
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div 
              key={i} 
              className="h-4 bg-gradient-to-r from-muted/60 to-muted/30 rounded-full"
              style={{ width: `${75 + Math.random() * 25}%` }}
            />
          ))}
        </div>
      </div>

      {/* Reactions Skeleton */}
      <div className="mt-8 pt-6 border-t border-border/50">
        <div className="flex items-center justify-center gap-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div 
              key={i} 
              className="w-12 h-12 bg-gradient-to-br from-muted to-muted/60 rounded-full"
            />
          ))}
        </div>
      </div>

      {/* Related Posts Skeleton */}
      <div className="mt-10 pt-8 border-t border-border/50">
        <div className="h-6 bg-muted rounded-lg w-40 mb-6" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-card rounded-xl border border-border/50 overflow-hidden">
              <div className="h-32 bg-gradient-to-br from-muted to-muted/60" />
              <div className="p-4 space-y-2">
                <div className="h-4 bg-muted rounded-full w-[80%]" />
                <div className="h-3 bg-muted/60 rounded-full w-[60%]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});

BlogPostSkeleton.displayName = "BlogPostSkeleton";
export default BlogPostSkeleton;

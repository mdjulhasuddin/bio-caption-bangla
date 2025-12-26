import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Calendar, Eye, Sparkles } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { bn } from "date-fns/locale";

const BlogPreview = () => {
  // Fetch 6 most popular posts based on view_count
  const { data: popularPosts, isLoading } = useQuery({
    queryKey: ['popular-posts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('posts')
        .select('id, title, slug, excerpt, featured_image, view_count, published_at, categories(name)')
        .eq('status', 'published')
        .order('view_count', { ascending: false })
        .limit(6);
      
      if (error) throw error;
      return data;
    },
  });

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), 'd MMMM, yyyy', { locale: bn });
    } catch {
      return dateString;
    }
  };

  return (
    <section className="pt-8 pb-20 bg-gradient-to-b from-secondary/30 via-background to-secondary/20">
      <div className="container mx-auto px-4">
        {/* Section Header - Beautiful Bengali Typography */}
        <div className="text-center mb-16">
          {/* Decorative Element */}
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="h-[2px] w-12 bg-gradient-to-r from-transparent to-primary/60"></div>
            <Sparkles className="w-5 h-5 text-primary animate-pulse" />
            <div className="h-[2px] w-12 bg-gradient-to-l from-transparent to-primary/60"></div>
          </div>
          
          {/* Main Title with Bengali Typography */}
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 leading-tight">
            <span className="bg-gradient-to-r from-primary via-accent to-primary bg-[length:200%_auto] animate-gradient bg-clip-text text-transparent">
              সাম্প্রতিক ব্লগ পোস্ট
            </span>
          </h2>
          
          {/* Subtitle with elegant styling */}
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed mb-8">
            <span className="relative">
              সোশ্যাল মিডিয়া টিপস, বায়ো আইডিয়া এবং আরও অনেক কিছু পড়ুন
              <span className="absolute -bottom-2 left-0 right-0 h-[3px] bg-gradient-to-r from-transparent via-primary/30 to-transparent"></span>
            </span>
          </p>
          
          {/* View All Button */}
          <Link to="/blog">
            <Button 
              variant="outline" 
              className="group px-8 py-3 text-base border-2 border-primary/30 text-primary hover:border-primary hover:bg-primary/10 hover:text-primary rounded-full transition-all duration-300"
            >
              <span className="mr-2">সব পোস্ট দেখুন</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-transform duration-300" />
            </Button>
          </Link>
        </div>

        {/* Blog Grid - 6 Popular Posts */}
        {isLoading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[...Array(6)].map((_, index) => (
              <div 
                key={index}
                className="bg-card rounded-2xl border border-border overflow-hidden animate-pulse"
              >
                <div className="h-52 bg-muted"></div>
                <div className="p-6 space-y-4">
                  <div className="h-6 bg-muted rounded w-3/4"></div>
                  <div className="h-4 bg-muted rounded w-full"></div>
                  <div className="h-4 bg-muted rounded w-2/3"></div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {popularPosts?.map((post, index) => (
              <Link 
                to={`/blog/${post.slug}`} 
                key={post.id}
                className="group"
              >
                <article 
                  className="h-full bg-card rounded-2xl border border-border overflow-hidden shadow-card hover:shadow-glow transition-all duration-500 hover:-translate-y-2 animate-fade-up"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  {/* Image with Overlay */}
                  <div className="relative h-52 overflow-hidden">
                    {post.featured_image ? (
                      <img
                        src={post.featured_image}
                        alt={post.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                        <Sparkles className="w-12 h-12 text-primary/40" />
                      </div>
                    )}
                    
                    {/* Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    
                    {/* Category Badge */}
                    {post.categories && (
                      <div className="absolute top-4 left-4">
                        <span className="px-4 py-1.5 rounded-full text-xs font-semibold bg-primary/90 text-primary-foreground shadow-lg backdrop-blur-sm">
                          {post.categories.name}
                        </span>
                      </div>
                    )}
                    
                    {/* View Count Badge */}
                    <div className="absolute top-4 right-4">
                      <span className="px-3 py-1.5 rounded-full text-xs font-medium bg-black/50 text-white backdrop-blur-sm flex items-center gap-1.5">
                        <Eye className="w-3 h-3" />
                        {post.view_count || 0}
                      </span>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-6">
                    <h3 className="text-xl font-bold text-foreground mb-3 line-clamp-2 group-hover:text-primary transition-colors duration-300 leading-relaxed">
                      {post.title}
                    </h3>
                    
                    {post.excerpt && (
                      <p className="text-muted-foreground text-sm mb-4 line-clamp-2 leading-relaxed">
                        {post.excerpt}
                      </p>
                    )}

                    {/* Meta */}
                    <div className="flex items-center justify-between text-xs text-muted-foreground pt-4 border-t border-border/50">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{post.published_at ? formatDate(post.published_at) : 'প্রকাশিত'}</span>
                      </div>
                      <span className="text-primary font-medium group-hover:underline">
                        পড়ুন →
                      </span>
                    </div>
                  </div>
                </article>
              </Link>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!isLoading && (!popularPosts || popularPosts.length === 0) && (
          <div className="text-center py-16">
            <Sparkles className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
            <p className="text-xl text-muted-foreground">শীঘ্রই নতুন পোস্ট আসছে...</p>
          </div>
        )}
      </div>
    </section>
  );
};

export default BlogPreview;

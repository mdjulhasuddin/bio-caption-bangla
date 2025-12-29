import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Calendar, ArrowRight, Sparkles } from "lucide-react";

interface Post {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  featured_image: string | null;
  published_at: string | null;
  created_at: string;
  category_id: string | null;
}

interface RelatedPostsProps {
  currentPostId: string;
  categoryId: string | null;
  tagIds: string[];
}

const RelatedPosts = ({ currentPostId, categoryId, tagIds }: RelatedPostsProps) => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRelatedPosts();
  }, [currentPostId, categoryId, tagIds]);

  const fetchRelatedPosts = async () => {
    try {
      let relatedPosts: Post[] = [];

      // First, try to get posts with same category
      if (categoryId) {
        const { data: categoryPosts } = await supabase
          .from("posts")
          .select("*")
          .eq("status", "published")
          .eq("category_id", categoryId)
          .neq("id", currentPostId)
          .order("published_at", { ascending: false })
          .limit(3);

        if (categoryPosts) {
          relatedPosts = categoryPosts;
        }
      }

      // If not enough posts, get posts with same tags
      if (relatedPosts.length < 3 && tagIds.length > 0) {
        const { data: postTagsData } = await supabase
          .from("post_tags")
          .select("post_id")
          .in("tag_id", tagIds)
          .neq("post_id", currentPostId);

        if (postTagsData && postTagsData.length > 0) {
          const postIds = [...new Set(postTagsData.map(pt => pt.post_id))];
          const existingIds = relatedPosts.map(p => p.id);
          const newPostIds = postIds.filter(id => !existingIds.includes(id));

          if (newPostIds.length > 0) {
            const { data: tagPosts } = await supabase
              .from("posts")
              .select("*")
              .eq("status", "published")
              .in("id", newPostIds)
              .limit(3 - relatedPosts.length);

            if (tagPosts) {
              relatedPosts = [...relatedPosts, ...tagPosts];
            }
          }
        }
      }

      // If still not enough, get recent posts
      if (relatedPosts.length < 3) {
        const existingIds = [currentPostId, ...relatedPosts.map(p => p.id)];
        const { data: recentPosts } = await supabase
          .from("posts")
          .select("*")
          .eq("status", "published")
          .not("id", "in", `(${existingIds.join(",")})`)
          .order("published_at", { ascending: false })
          .limit(3 - relatedPosts.length);

        if (recentPosts) {
          relatedPosts = [...relatedPosts, ...recentPosts];
        }
      }

      setPosts(relatedPosts.slice(0, 3));
    } catch (error) {
      console.error("Error fetching related posts:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("bn-BD", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  if (loading || posts.length === 0) {
    return null;
  }

  return (
    <section className="mt-10 sm:mt-12 lg:mt-16 pt-6 sm:pt-8 lg:pt-10 border-t border-border/50">
      {/* Beautiful Section Header */}
      <div className="text-center mb-6 sm:mb-8 lg:mb-10">
        <div className="flex items-center justify-center gap-2 sm:gap-3 mb-3 sm:mb-4">
          <div className="h-[2px] w-8 sm:w-10 bg-gradient-to-r from-transparent to-primary/60"></div>
          <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-primary animate-pulse" />
          <div className="h-[2px] w-8 sm:w-10 bg-gradient-to-l from-transparent to-primary/60"></div>
        </div>
        <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold mb-2 sm:mb-3">
          <span className="bg-gradient-to-r from-primary via-accent to-primary bg-[length:200%_auto] animate-gradient bg-clip-text text-transparent">
            সম্পর্কিত পোস্ট
          </span>
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground">আরও পড়ুন একই বিষয়ে</p>
      </div>
      
      {/* Posts Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">
        {posts.map((post) => (
          <Link
            key={post.id}
            to={`/blog/${post.slug}`}
            className="group bg-card rounded-xl border border-border overflow-hidden hover:shadow-lg hover:border-primary/30 transition-all duration-300"
          >
            {post.featured_image && (
              <div className="aspect-video overflow-hidden">
                <img
                  src={post.featured_image}
                  alt={post.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
            )}
            <div className="p-3 sm:p-4">
              <h3 className="font-semibold text-sm sm:text-base text-foreground group-hover:text-primary transition-colors line-clamp-2 mb-2 sm:mb-3 font-bengali">
                {post.title}
              </h3>
              <div className="flex items-center justify-between text-xs sm:text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  {formatDate(post.published_at || post.created_at)}
                </span>
                <span className="flex items-center gap-1 text-primary group-hover:gap-2 transition-all font-medium">
                  পড়ুন <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default RelatedPosts;

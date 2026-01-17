import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Helmet } from "react-helmet-async";
import { ArrowLeft, Calendar, Clock, Tag, Eye } from "lucide-react";
import PostReactions from "@/components/blog/PostReactions";
import BookmarkButton from "@/components/blog/BookmarkButton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import CommentSection from "@/components/blog/CommentSection";
import ShareButtons from "@/components/blog/ShareButtons";
import RelatedPosts from "@/components/blog/RelatedPosts";
import TableOfContents from "@/components/blog/TableOfContents";
import ReadingProgress from "@/components/blog/ReadingProgress";
import StyledContent from "@/components/blog/StyledContent";
import BlogPostSkeleton from "@/components/blog/BlogPostSkeleton";
import { InContentAd } from "@/components/GoogleAdSense";
interface Category {
  id: string;
  name: string;
  slug: string;
}
interface TagType {
  id: string;
  name: string;
  slug: string;
}
interface Post {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string | null;
  featured_image: string | null;
  published_at: string | null;
  created_at: string;
  category_id: string | null;
  meta_title: string | null;
  meta_description: string | null;
  focus_keyword: string | null;
  view_count: number;
  show_toc: boolean;
}
const BlogPost = () => {
  const {
    slug
  } = useParams<{
    slug: string;
  }>();
  const [post, setPost] = useState<Post | null>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [tags, setTags] = useState<TagType[]>([]);
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (slug) {
      fetchPost();
    }
  }, [slug]);
  const fetchPost = async () => {
    try {
      const {
        data: postData,
        error: postError
      } = await supabase.from("posts").select("*").eq("slug", slug).eq("status", "published").maybeSingle();
      if (postError) throw postError;
      setPost(postData);
      if (postData) {
        // Increment view count
        incrementViewCount(postData.id);

        // Fetch category
        if (postData.category_id) {
          const {
            data: catData
          } = await supabase.from("categories").select("*").eq("id", postData.category_id).maybeSingle();
          setCategory(catData);
        }

        // Fetch tags
        const {
          data: postTagsData
        } = await supabase.from("post_tags").select("tag_id").eq("post_id", postData.id);
        if (postTagsData && postTagsData.length > 0) {
          const fetchedTagIds = postTagsData.map(pt => pt.tag_id);
          setTagIds(fetchedTagIds);
          const {
            data: tagsData
          } = await supabase.from("tags").select("*").in("id", fetchedTagIds);
          setTags(tagsData || []);
        } else {
          setTagIds([]);
        }
      }
    } catch (error) {
      console.error("Error fetching post:", error);
    } finally {
      setLoading(false);
    }
  };
  const incrementViewCount = async (postId: string) => {
    try {
      await supabase.functions.invoke('increment-view', {
        body: {
          postId
        }
      });
    } catch (error) {
      console.error("Error incrementing view count:", error);
    }
  };
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("bn-BD", {
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  };
  const estimateReadTime = (content: string) => {
    const wordsPerMinute = 200;
    const words = content.split(/\s+/).length;
    const minutes = Math.ceil(words / wordsPerMinute);
    return `${minutes} মিনিট`;
  };
  const formatViewCount = (count: number) => {
    if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}K`;
    }
    return count.toString();
  };
  // Canonical base (used by Google/search + sharing previews)
  const canonicalBase = "https://biocaptionbangla.com";
  const siteUrl = canonicalBase;

  const stripHtml = (html: string) =>
    html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

  const truncate = (text: string, max: number) =>
    text.length > max ? text.slice(0, max - 1).trimEnd() + "…" : text;

  // Show loading skeleton while fetching
  if (loading) {
    return (
      <>
        <Navbar />
        <BlogPostSkeleton />
        <Footer />
      </>
    );
  }

  // Show not found if post doesn't exist
  if (!post) {
    return (
      <>
        <Navbar />
        <main className="min-h-screen bg-background pt-16 sm:pt-20">
          <div className="container mx-auto px-4 py-12 text-center">
            <h1 className="text-2xl font-bold text-foreground mb-4">পোস্ট পাওয়া যায়নি</h1>
            <p className="text-muted-foreground mb-6">দুঃখিত, এই পোস্টটি খুঁজে পাওয়া যায়নি।</p>
            <Link to="/blog">
              <Button variant="outline">
                <ArrowLeft className="w-4 h-4 mr-2" />
                সব পোস্ট দেখুন
              </Button>
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const pageUrl = `${canonicalBase}/blog/${post.slug}`;

  const rawTitle = (post.meta_title || post.title || "").trim();
  const metaTitle = rawTitle.includes("Bio Caption Bangla")
    ? rawTitle
    : `${rawTitle} | Bio Caption Bangla`;

  const rawDescription =
    post.meta_description ||
    post.excerpt ||
    stripHtml(post.content) ||
    "বাংলায় সেরা বায়ো, ক্যাপশন ও স্ট্যাটাস কালেকশন।";

  const metaDescription = truncate(rawDescription, 155);
  // Dynamic OG Image - use edge function for blog posts with featured image as background
  const featuredImageParam = post.featured_image ? `&image=${encodeURIComponent(post.featured_image)}` : '';
  const dynamicOgImage = `https://gdgughttpsetlqplqmnn.supabase.co/functions/v1/og-image?path=/blog/${post.slug}&title=${encodeURIComponent(post.title)}${featuredImageParam}&format=image`;
  const ogImage = dynamicOgImage;

  // JSON-LD Structured Data for Article
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": post.title,
    "description": metaDescription,
    "image": ogImage,
    "datePublished": post.published_at || post.created_at,
    "dateModified": post.published_at || post.created_at,
    "author": {
      "@type": "Organization",
      "name": "Bio Caption Bangla",
      "url": siteUrl
    },
    "publisher": {
      "@type": "Organization",
      "name": "Bio Caption Bangla",
      "logo": {
        "@type": "ImageObject",
        "url": `${siteUrl}/favicon.ico`
      }
    },
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": pageUrl
    },
    ...(category && { "articleSection": category.name }),
    ...(tags.length > 0 && { "keywords": tags.map(t => t.name).join(", ") })
  };

  // JSON-LD Structured Data for BreadcrumbList
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "হোম",
        "item": siteUrl
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "ব্লগ",
        "item": `${siteUrl}/blog`
      },
      ...(category ? [{
        "@type": "ListItem",
        "position": 3,
        "name": category.name,
        "item": `${siteUrl}/blog?category=${category.slug}`
      }] : []),
      {
        "@type": "ListItem",
        "position": category ? 4 : 3,
        "name": post.title,
        "item": pageUrl
      }
    ]
  };

  return <>
      <Helmet prioritizeSeoTags>
        {/* JSON-LD Structured Data */}
        <script type="application/ld+json">
          {JSON.stringify(articleJsonLd)}
        </script>
        <script type="application/ld+json">
          {JSON.stringify(breadcrumbJsonLd)}
        </script>
        {/* Basic Meta Tags */}
        <title>{metaTitle}</title>
        <meta name="description" content={metaDescription} />
        {post.focus_keyword && <meta name="keywords" content={post.focus_keyword} />}
        <link rel="canonical" href={pageUrl} />
        {/* Open Graph Tags */}
        <meta property="og:type" content="article" />
        <meta property="og:title" content={metaTitle} />
        <meta property="og:description" content={metaDescription} />
        <meta property="og:url" content={pageUrl} />
        <meta property="og:image" content={ogImage} />
        <meta property="og:image:alt" content={post.title} />
        <meta property="og:site_name" content="Bio Caption Bangla" />
        <meta property="og:locale" content="bn_BD" />
        {post.published_at && <meta property="article:published_time" content={post.published_at} />}
        {category && <meta property="article:section" content={category.name} />}
        {tags.map(tag => <meta key={tag.id} property="article:tag" content={tag.name} />)}
        
        {/* Twitter Card Tags */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={metaTitle} />
        <meta name="twitter:description" content={metaDescription} />
        <meta name="twitter:image" content={ogImage} />
      </Helmet>

      <ReadingProgress />
      <Navbar />

      <main className="min-h-screen bg-background pt-16 sm:pt-20">
        <article className="container mx-auto px-3 sm:px-4 lg:px-6 py-6 sm:py-8 lg:py-12 max-w-4xl">
          {/* Back Button */}
          <Link to="/blog" className="inline-flex items-center gap-2 text-sm sm:text-base text-muted-foreground hover:text-primary transition-colors mb-4 sm:mb-6 lg:mb-8 group">
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            <span>সব পোস্ট দেখুন</span>
          </Link>

          {/* Featured Image */}
          {post.featured_image && (
            <div className="mb-6 sm:mb-8 lg:mb-10 rounded-xl sm:rounded-2xl overflow-hidden shadow-lg">
              <img 
                src={post.featured_image} 
                alt={post.title} 
                className="w-full h-auto object-cover aspect-video sm:aspect-[16/9] lg:aspect-[2/1]" 
              />
            </div>
          )}

          {/* Post Header */}
          <header className="mb-6 sm:mb-8 lg:mb-10">
            {/* Category */}
            {category && (
              <Badge variant="secondary" className="mb-3 sm:mb-4 text-xs sm:text-sm px-3 py-1">
                {category.name}
              </Badge>
            )}

            <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-bold text-foreground font-bengali leading-snug sm:leading-tight lg:leading-[1.2] mb-4 sm:mb-5 break-words">
              {post.title}
            </h1>

            {/* Post Description/Excerpt */}
            {post.excerpt && (
              <div className="mb-4 sm:mb-5 p-4 sm:p-5 bg-secondary/30 border border-border/50 rounded-xl">
                <p className="text-base sm:text-lg text-muted-foreground font-bengali leading-relaxed">
                  {post.excerpt}
                </p>
              </div>
            )}

            {/* Meta Info */}
            <div className="flex flex-col gap-3 sm:gap-4">
              {/* Meta Info Row - Date, Time, Views, Bookmark (on mobile) */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 md:gap-4 text-xs sm:text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5 bg-secondary/50 px-2.5 py-1 rounded-full">
                  <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0 text-primary" />
                  <span className="truncate">{formatDate(post.published_at || post.created_at)}</span>
                </span>
                <span className="flex items-center gap-1.5 bg-secondary/50 px-2.5 py-1 rounded-full">
                  <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0 text-primary" />
                  <span>{estimateReadTime(post.content)} পড়া</span>
                </span>
                <span className="flex items-center gap-1.5 bg-secondary/50 px-2.5 py-1 rounded-full">
                  <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0 text-primary" />
                  <span>{formatViewCount(post.view_count || 0)} বার পড়া হয়েছে</span>
                </span>
                {/* Bookmark Button - inline on mobile */}
                <BookmarkButton 
                  postId={post.id} 
                  postTitle={post.title} 
                  postSlug={post.slug} 
                  postImage={post.featured_image} 
                />
              </div>

            </div>
          </header>

          {/* Table of Contents */}
          {post.show_toc && <TableOfContents content={post.content} />}

          {/* In-Content Ad - Before Content */}
          <InContentAd className="my-6" />

          {/* Post Content */}
          <div className="prose-container">
            <StyledContent content={post.content} />
          </div>

          {/* In-Content Ad - After Content */}
          <InContentAd className="my-8" />

          {/* Post Reactions */}
          <PostReactions postId={post.id} />

          {/* Share Buttons */}
          

          {/* Related Posts */}
          <RelatedPosts currentPostId={post.id} categoryId={post.category_id} tagIds={tagIds} />

          {/* Comments Section */}
          <CommentSection postId={post.id} />
        </article>
      </main>

      <Footer />
    </>;
};
export default BlogPost;
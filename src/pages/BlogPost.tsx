import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Helmet } from "react-helmet-async";
import { ArrowLeft, Calendar, Clock, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import BlogPostSkeleton from "@/components/blog/BlogPostSkeleton";
import StyledContent from "@/components/blog/StyledContent";
import TableOfContents from "@/components/blog/TableOfContents";
import RelatedPosts from "@/components/blog/RelatedPosts";
import CommentSection from "@/components/blog/CommentSection";
import ReadingProgress from "@/components/blog/ReadingProgress";
import BookmarkButton from "@/components/blog/BookmarkButton";
import PostReactions from "@/components/blog/PostReactions";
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
  updated_at?: string | null;
  category_id: string | null;
  meta_title: string | null;
  meta_description: string | null;
  focus_keyword: string | null;
  view_count: number;
  show_toc: boolean;
}

const BlogPost = () => {
  const { slug } = useParams<{ slug: string }>();

  const [post, setPost] = useState<Post | null>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [tags, setTags] = useState<TagType[]>([]);
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const siteUrl = "https://biocaptionbangla.com";

  useEffect(() => {
    if (slug) fetchPost();
  }, [slug]);

  const fetchPost = async () => {
    try {
      const { data: postData } = await supabase
        .from("posts")
        .select("*")
        .eq("slug", slug)
        .eq("status", "published")
        .maybeSingle();

      if (!postData) return;

      setPost(postData);

      // increment view
      await supabase.functions.invoke("increment-view", {
        body: { postId: postData.id },
      });

      if (postData.category_id) {
        const { data: cat } = await supabase
          .from("categories")
          .select("*")
          .eq("id", postData.category_id)
          .maybeSingle();
        setCategory(cat);
      }

      const { data: postTags } = await supabase.from("post_tags").select("tag_id").eq("post_id", postData.id);

      if (postTags?.length) {
        const ids = postTags.map((t) => t.tag_id);
        setTagIds(ids);
        const { data: tagsData } = await supabase.from("tags").select("*").in("id", ids);
        setTags(tagsData || []);
      }
    } finally {
      setLoading(false);
    }
  };

  const stripHtml = (html: string) =>
    html
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  const estimateReadTime = (content: string) => `${Math.ceil(content.split(/\s+/).length / 200)} মিনিট`;

  if (loading) {
    return (
      <>
        <Navbar />
        <BlogPostSkeleton />
        <Footer />
      </>
    );
  }

  if (!post) {
    return (
      <>
        <Navbar />
        <main className="min-h-screen pt-20 text-center">
          <h1 className="text-2xl font-bold">পোস্ট পাওয়া যায়নি</h1>
          <Link to="/blog">
            <Button className="mt-4">সব পোস্ট দেখুন</Button>
          </Link>
        </main>
        <Footer />
      </>
    );
  }

  const pageUrl = `${siteUrl}/blog/${post.slug}`;

  const metaTitle =
    post.meta_title && post.meta_title.includes("Bio Caption Bangla")
      ? post.meta_title
      : `${post.meta_title || post.title} | Bio Caption Bangla`;

  const metaDescription = post.meta_description || post.excerpt || stripHtml(post.content).slice(0, 155);

  const ogImage = post.featured_image ? post.featured_image : `${siteUrl}/og-image.png`;

  // =======================
  // FINAL ARTICLE SCHEMA
  // =======================
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: metaDescription,
    image: [ogImage],
    datePublished: post.published_at || post.created_at,
    dateModified: post.updated_at || post.published_at || post.created_at,
    wordCount: stripHtml(post.content).split(/\s+/).length,
    author: {
      "@type": "Person",
      name: "Bio Caption Bangla",
    },
    publisher: {
      "@type": "Organization",
      name: "Bio Caption Bangla",
      logo: {
        "@type": "ImageObject",
        url: `${siteUrl}/favicon.ico`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": pageUrl,
    },
    ...(category && { articleSection: category.name }),
    ...(tags.length && { keywords: tags.map((t) => t.name).join(", ") }),
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "হোম", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "ব্লগ", item: `${siteUrl}/blog` },
      ...(category
        ? [
            {
              "@type": "ListItem",
              position: 3,
              name: category.name,
              item: `${siteUrl}/blog?category=${category.slug}`,
            },
          ]
        : []),
      {
        "@type": "ListItem",
        position: category ? 4 : 3,
        name: post.title,
        item: pageUrl,
      },
    ],
  };

  return (
    <>
      <Helmet prioritizeSeoTags>
        <title>{metaTitle}</title>
        <meta name="description" content={metaDescription} />
        {post.focus_keyword && <meta name="keywords" content={post.focus_keyword} />}
        <link rel="canonical" href={pageUrl} />

        <script type="application/ld+json">{JSON.stringify(articleJsonLd)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbJsonLd)}</script>

        <meta property="og:type" content="article" />
        <meta property="og:title" content={metaTitle} />
        <meta property="og:description" content={metaDescription} />
        <meta property="og:image" content={ogImage} />
        <meta property="og:url" content={pageUrl} />
        <meta property="og:site_name" content="Bio Caption Bangla" />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={metaTitle} />
        <meta name="twitter:description" content={metaDescription} />
        <meta name="twitter:image" content={ogImage} />
      </Helmet>

      <ReadingProgress />
      <Navbar />

      <main className="min-h-screen pt-20">
        <article className="container mx-auto max-w-4xl px-4 py-10">
          <Link to="/blog" className="flex items-center gap-2 mb-6">
            <ArrowLeft size={16} /> সব পোস্ট
          </Link>

          {post.featured_image && <img src={post.featured_image} alt={post.title} className="rounded-xl mb-6" />}

          {category && <Badge className="mb-3">{category.name}</Badge>}

          <h1 className="text-3xl font-bold mb-4">{post.title}</h1>

          <div className="flex gap-4 text-sm text-muted-foreground mb-6">
            <span>
              <Calendar size={14} /> {post.published_at}
            </span>
            <span>
              <Clock size={14} /> {estimateReadTime(post.content)}
            </span>
            <span>
              <Eye size={14} /> {post.view_count}
            </span>
            <BookmarkButton postId={post.id} postTitle={post.title} postSlug={post.slug} />
          </div>

          {post.show_toc && <TableOfContents content={post.content} />}

          <InContentAd className="my-6" />

          <StyledContent content={post.content} />

          <PostReactions postId={post.id} />

          <RelatedPosts currentPostId={post.id} categoryId={post.category_id} tagIds={tagIds} />

          <CommentSection postId={post.id} />
        </article>
      </main>

      <Footer />
    </>
  );
};

export default BlogPost;

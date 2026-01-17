import { useState, useEffect, useCallback } from "react";
import { Helmet } from "react-helmet-async";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  Calendar,
  ArrowRight,
  FileText,
  Tag,
  FolderOpen,
  X,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  Loader2,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import BookmarksList from "@/components/blog/BookmarksList";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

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
  excerpt: string | null;
  content: string;
  featured_image: string | null;
  published_at: string | null;
  created_at: string;
  category_id: string | null;
}

const Blog = () => {
  const siteUrl = "https://biocaptionbangla.com";

  const [posts, setPosts] = useState<Post[]>([]);
  const [searchResults, setSearchResults] = useState<Post[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<TagType[]>([]);
  const [postTags, setPostTags] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [isFullTextSearch, setIsFullTextSearch] = useState(false);

  const postsPerPage = 9;

  /* ---------------- Debounce Search ---------------- */
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    fetchData();
  }, []);

  /* ---------------- Search ---------------- */
  const performSearch = useCallback(async (query: string) => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setIsFullTextSearch(false);
      return;
    }

    setSearching(true);
    try {
      const { data } = await supabase.rpc("search_posts", {
        search_query: trimmed,
      });
      setSearchResults(data || []);
      setIsFullTextSearch(true);
    } catch {
      setIsFullTextSearch(false);
    } finally {
      setSearching(false);
    }
  }, []);

  useEffect(() => {
    if (debouncedQuery) {
      performSearch(debouncedQuery);
    } else {
      setSearchResults([]);
      setIsFullTextSearch(false);
    }
  }, [debouncedQuery, performSearch]);

  /* ---------------- Fetch Data ---------------- */
  const fetchData = async () => {
    try {
      const [postsRes, categoriesRes, tagsRes, postTagsRes] = await Promise.all([
        supabase
          .from("posts")
          .select("id,title,slug,excerpt,content,featured_image,published_at,created_at,category_id")
          .eq("status", "published")
          .order("published_at", { ascending: false }),
        supabase.from("categories").select("*"),
        supabase.from("tags").select("*"),
        supabase.from("post_tags").select("post_id, tag_id"),
      ]);

      setPosts(postsRes.data || []);
      setCategories(categoriesRes.data || []);
      setTags(tagsRes.data || []);

      const tagMap: Record<string, string[]> = {};
      postTagsRes.data?.forEach((pt) => {
        if (!tagMap[pt.post_id]) tagMap[pt.post_id] = [];
        tagMap[pt.post_id].push(pt.tag_id);
      });
      setPostTags(tagMap);
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- Helpers ---------------- */
  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("bn-BD", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

  const basePosts = isFullTextSearch && debouncedQuery ? searchResults : posts;

  const filteredPosts = basePosts.filter((post) => {
    if (selectedCategory && post.category_id !== selectedCategory) return false;
    if (selectedTag && !postTags[post.id]?.includes(selectedTag)) return false;
    return true;
  });

  const totalPages = Math.ceil(filteredPosts.length / postsPerPage);
  const paginatedPosts = filteredPosts.slice((currentPage - 1) * postsPerPage, currentPage * postsPerPage);

  /* =========================
     SEO: ItemList + Breadcrumb
     ========================= */
  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Bio Caption Bangla Blog",
    description: "বাংলায় সোশ্যাল মিডিয়া বায়ো, ক্যাপশন ও স্ট্যাটাস সম্পর্কিত ব্লগ পোস্ট",
    itemListOrder: "Descending",
    numberOfItems: filteredPosts.length,
    itemListElement: filteredPosts.map((post, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: `${siteUrl}/blog/${post.slug}`,
      name: post.title,
    })),
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "হোম",
        item: siteUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "ব্লগ",
        item: `${siteUrl}/blog`,
      },
    ],
  };

  return (
    <>
      {/* ================= SEO ================= */}
      <Helmet prioritizeSeoTags>
        <title>ব্লগ | Bio Caption Bangla</title>
        <meta
          name="description"
          content="বাংলায় সোশ্যাল মিডিয়া বায়ো, ক্যাপশন ও স্ট্যাটাস লেখার টিপস এবং গাইড পড়ুন।"
        />
        <link rel="canonical" href={`${siteUrl}/blog`} />

        <script type="application/ld+json">{JSON.stringify(itemListJsonLd)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbJsonLd)}</script>

        <meta property="og:type" content="website" />
        <meta property="og:title" content="ব্লগ | Bio Caption Bangla" />
        <meta property="og:description" content="বাংলা সোশ্যাল মিডিয়া টিপস ব্লগ" />
        <meta property="og:url" content={`${siteUrl}/blog`} />
        <meta property="og:image" content={`${siteUrl}/og-image.png`} />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="ব্লগ | Bio Caption Bangla" />
        <meta name="twitter:description" content="বাংলায় বায়ো ও ক্যাপশন সম্পর্কিত ব্লগ" />
        <meta name="twitter:image" content={`${siteUrl}/og-image.png`} />
      </Helmet>

      {/* ================= UI ================= */}
      <div className="min-h-screen bg-background">
        <Navbar />

        <main className="pt-24 pb-16">
          <div className="container mx-auto px-4">
            <h1 className="text-4xl font-bold text-center mb-10 font-bengali">ব্লগ</h1>

            {/* Bookmarks */}
            <div className="flex justify-center mb-6">
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="outline" className="gap-2">
                    <Bookmark className="w-4 h-4" /> সংরক্ষিত পোস্ট
                  </Button>
                </SheetTrigger>
                <SheetContent side="right">
                  <SheetHeader>
                    <SheetTitle>সংরক্ষিত পোস্ট</SheetTitle>
                  </SheetHeader>
                  <BookmarksList />
                </SheetContent>
              </Sheet>
            </div>

            {/* Grid */}
            {loading ? (
              <div className="text-center py-16">
                <Loader2 className="w-8 h-8 animate-spin mx-auto" />
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                {paginatedPosts.map((post) => (
                  <Link to={`/blog/${post.slug}`} key={post.id}>
                    <article className="bg-card rounded-2xl border overflow-hidden hover:shadow-lg transition">
                      {post.featured_image && (
                        <img src={post.featured_image} alt={post.title} className="aspect-video w-full object-cover" />
                      )}
                      <div className="p-5">
                        <h2 className="text-xl font-semibold mb-3 line-clamp-2">{post.title}</h2>
                        <p className="text-sm text-muted-foreground line-clamp-3 mb-4">
                          {post.excerpt || post.content.slice(0, 140) + "..."}
                        </p>
                        <div className="flex justify-between items-center text-xs text-muted-foreground">
                          <span>
                            <Calendar className="inline w-3 h-3 mr-1" />
                            {formatDate(post.published_at || post.created_at)}
                          </span>
                          <span className="text-primary flex items-center gap-1">
                            পড়ুন <ArrowRight className="w-4 h-4" />
                          </span>
                        </div>
                      </div>
                    </article>
                  </Link>
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-12">
                <Button
                  variant="outline"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>

                {Array.from({ length: totalPages }).map((_, i) => (
                  <Button
                    key={i}
                    variant={currentPage === i + 1 ? "default" : "outline"}
                    onClick={() => setCurrentPage(i + 1)}
                  >
                    {i + 1}
                  </Button>
                ))}

                <Button
                  variant="outline"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
};

export default Blog;

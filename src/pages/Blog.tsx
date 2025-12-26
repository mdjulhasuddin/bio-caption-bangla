import { useState, useEffect, useCallback } from "react";
import { Helmet } from "react-helmet-async";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Calendar, ArrowRight, FileText, Tag, FolderOpen, Search, X, ChevronLeft, ChevronRight, Bookmark, Loader2, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import BookmarksList from "@/components/blog/BookmarksList";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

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
  rank?: number;
}

const Blog = () => {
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

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    fetchData();
  }, []);

  // Full-text search with input validation
  const performSearch = useCallback(async (query: string) => {
    const trimmedQuery = query.trim();
    
    if (!trimmedQuery) {
      setSearchResults([]);
      setIsFullTextSearch(false);
      return;
    }

    // Input validation: length check
    if (trimmedQuery.length > 200) {
      console.warn("Search query too long, truncating");
      return;
    }

    // Minimum length check to avoid single character searches
    if (trimmedQuery.length < 2) {
      setSearchResults([]);
      setIsFullTextSearch(false);
      return;
    }

    setSearching(true);
    try {
      const { data, error } = await supabase
        .rpc('search_posts', { search_query: trimmedQuery });

      if (error) {
        console.error("Search error:", error);
        // Fallback to client-side search
        setIsFullTextSearch(false);
        return;
      }

      setSearchResults(data || []);
      setIsFullTextSearch(true);
    } catch (error) {
      console.error("Search error:", error);
      setIsFullTextSearch(false);
    } finally {
      setSearching(false);
    }
  }, []);

  useEffect(() => {
    if (debouncedQuery.trim()) {
      performSearch(debouncedQuery);
    } else {
      setSearchResults([]);
      setIsFullTextSearch(false);
    }
  }, [debouncedQuery, performSearch]);

  const fetchData = async () => {
    try {
      const [postsRes, categoriesRes, tagsRes, postTagsRes] = await Promise.all([
        supabase
          .from("posts")
          .select("id, title, slug, excerpt, content, featured_image, published_at, created_at, category_id")
          .eq("status", "published")
          .order("published_at", { ascending: false }),
        supabase.from("categories").select("*").order("name"),
        supabase.from("tags").select("*").order("name"),
        supabase.from("post_tags").select("post_id, tag_id"),
      ]);

      if (postsRes.error) throw postsRes.error;
      if (categoriesRes.error) throw categoriesRes.error;
      if (tagsRes.error) throw tagsRes.error;

      setPosts(postsRes.data || []);
      setCategories(categoriesRes.data || []);
      setTags(tagsRes.data || []);

      // Group tags by post_id
      const tagMap: Record<string, string[]> = {};
      postTagsRes.data?.forEach(pt => {
        if (!tagMap[pt.post_id]) tagMap[pt.post_id] = [];
        tagMap[pt.post_id].push(pt.tag_id);
      });
      setPostTags(tagMap);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("bn-BD", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  // Use search results if searching, otherwise filter posts
  const basePosts = isFullTextSearch && debouncedQuery ? searchResults : posts;

  const filteredPosts = basePosts.filter(post => {
    if (selectedCategory && post.category_id !== selectedCategory) return false;
    if (selectedTag && !postTags[post.id]?.includes(selectedTag)) return false;
    // If not using full-text search but have a query, do client-side filtering
    if (!isFullTextSearch && searchQuery && !debouncedQuery) {
      const query = searchQuery.toLowerCase();
      const matchesTitle = post.title.toLowerCase().includes(query);
      const matchesContent = post.content.toLowerCase().includes(query);
      const matchesExcerpt = post.excerpt?.toLowerCase().includes(query);
      if (!matchesTitle && !matchesContent && !matchesExcerpt) return false;
    }
    return true;
  });

  const getCategoryName = (categoryId: string | null) => {
    if (!categoryId) return null;
    return categories.find(c => c.id === categoryId)?.name;
  };

  const getPostTagNames = (postId: string) => {
    const tagIds = postTags[postId] || [];
    return tags.filter(t => tagIds.includes(t.id));
  };

  const clearFilters = () => {
    setSearchQuery("");
    setDebouncedQuery("");
    setSelectedCategory(null);
    setSelectedTag(null);
    setCurrentPage(1);
    setSearchResults([]);
    setIsFullTextSearch(false);
  };

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedQuery, selectedCategory, selectedTag]);

  // Pagination
  const totalPages = Math.ceil(filteredPosts.length / postsPerPage);
  const paginatedPosts = filteredPosts.slice(
    (currentPage - 1) * postsPerPage,
    currentPage * postsPerPage
  );

  return (
    <>
      <Helmet>
        <title>ব্লগ | Bio Caption বাংলা - সোশ্যাল মিডিয়া টিপস</title>
        <meta 
          name="description" 
          content="সোশ্যাল মিডিয়া বায়ো লেখার টিপস, আইডিয়া এবং গাইড পড়ুন। Facebook, Instagram, TikTok সহ সব প্ল্যাটফর্মের জন্য।" 
        />
      </Helmet>
      
      <div className="min-h-screen bg-background">
        <Navbar />
        
        <main className="pt-24 pb-16">
          <div className="container mx-auto px-4">
            {/* Header */}
            <div className="text-center mb-12">
              <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4 font-bengali">
                ব্লগ
              </h1>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-6">
                সোশ্যাল মিডিয়া বায়ো লেখার টিপস, আইডিয়া এবং সেরা প্র্যাকটিস জানুন
              </p>
              
              {/* Bookmarks Button */}
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="outline" className="gap-2">
                    <Bookmark className="w-4 h-4" />
                    সংরক্ষিত পোস্ট দেখুন
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
                  <SheetHeader>
                    <SheetTitle className="sr-only">সংরক্ষিত পোস্ট</SheetTitle>
                  </SheetHeader>
                  <BookmarksList />
                </SheetContent>
              </Sheet>
            </div>

            {/* Search & Filters */}
            <div className="mb-8 space-y-4">
            {/* Search */}
              <div className="relative max-w-lg mx-auto">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="পোস্ট খুঁজুন... (শিরোনাম, বিষয়বস্তু, ট্যাগ)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-12 pr-12 py-6 text-base rounded-xl border-2 focus:border-primary transition-colors"
                />
                {searching ? (
                  <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-primary animate-spin" />
                ) : searchQuery ? (
                  <button
                    onClick={() => {
                      setSearchQuery("");
                      setDebouncedQuery("");
                      setSearchResults([]);
                      setIsFullTextSearch(false);
                    }}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                ) : null}
              </div>

              {/* Search info */}
              {isFullTextSearch && debouncedQuery && (
                <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <span>স্মার্ট সার্চ ব্যবহার করে "{debouncedQuery}" খোঁজা হচ্ছে</span>
                </div>
              )}

              {/* Categories */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <FolderOpen className="w-4 h-4" />
                  ক্যাটাগরি:
                </span>
                <Badge
                  variant={selectedCategory === null ? "default" : "outline"}
                  className="cursor-pointer"
                  onClick={() => setSelectedCategory(null)}
                >
                  সব
                </Badge>
                {categories.map(cat => (
                  <Badge
                    key={cat.id}
                    variant={selectedCategory === cat.id ? "default" : "outline"}
                    className="cursor-pointer"
                    onClick={() => setSelectedCategory(cat.id)}
                  >
                    {cat.name}
                  </Badge>
                ))}
              </div>

              {/* Tags */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <Tag className="w-4 h-4" />
                  ট্যাগ:
                </span>
                <Badge
                  variant={selectedTag === null ? "default" : "outline"}
                  className="cursor-pointer"
                  onClick={() => setSelectedTag(null)}
                >
                  সব
                </Badge>
                {tags.map(tag => (
                  <Badge
                    key={tag.id}
                    variant={selectedTag === tag.id ? "default" : "outline"}
                    className="cursor-pointer"
                    onClick={() => setSelectedTag(tag.id)}
                  >
                    {tag.name}
                  </Badge>
                ))}
              </div>

              {/* Active Filters */}
              {(searchQuery || selectedCategory || selectedTag) && (
                <div className="flex items-center justify-center gap-2">
                  <span className="text-sm text-muted-foreground">
                    {filteredPosts.length} পোস্ট পাওয়া গেছে
                  </span>
                  <button
                    onClick={clearFilters}
                    className="text-sm text-primary hover:underline"
                  >
                    ফিল্টার সাফ করুন
                  </button>
                </div>
              )}
            </div>

            {/* Blog Grid */}
            {loading ? (
              <div className="text-center py-12">
                <Loader2 className="w-8 h-8 text-primary mx-auto animate-spin mb-4" />
                <p className="text-muted-foreground">লোড হচ্ছে...</p>
              </div>
            ) : searching ? (
              <div className="text-center py-12">
                <Loader2 className="w-8 h-8 text-primary mx-auto animate-spin mb-4" />
                <p className="text-muted-foreground">খোঁজা হচ্ছে...</p>
              </div>
            ) : filteredPosts.length === 0 ? (
              <div className="text-center py-16 bg-card rounded-2xl border border-border">
                <FileText className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <h2 className="text-xl font-semibold text-foreground mb-2">
                  {debouncedQuery ? `"${debouncedQuery}" এর কোন ফলাফল নেই` : "কোন পোস্ট নেই"}
                </h2>
                <p className="text-muted-foreground mb-4">
                  {debouncedQuery
                    ? "অন্য কিছু দিয়ে খোঁজার চেষ্টা করুন"
                    : selectedCategory || selectedTag 
                      ? "এই ফিল্টারে কোন পোস্ট পাওয়া যায়নি"
                      : "শীঘ্রই নতুন পোস্ট আসছে!"}
                </p>
              </div>
            ) : (
              <>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {paginatedPosts.map((post, index) => {
                    const categoryName = getCategoryName(post.category_id);
                    const postTagList = getPostTagNames(post.id);

                      return (
                        <Link 
                          to={`/blog/${post.slug}`}
                          key={post.id}
                          className="group block"
                        >
                          <article 
                            className="h-full bg-card rounded-2xl border border-border overflow-hidden shadow-card hover:shadow-soft transition-all duration-300 hover:-translate-y-1 animate-fade-up cursor-pointer"
                            style={{ animationDelay: `${index * 0.1}s` }}
                          >
                            {/* Featured Image */}
                            {post.featured_image && (
                              <div className="aspect-video overflow-hidden">
                                <img
                                  src={post.featured_image}
                                  alt={post.title}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                              </div>
                            )}

                            {/* Content */}
                            <div className="p-6">
                              {/* Category */}
                              {categoryName && (
                                <Badge variant="secondary" className="mb-3">
                                  {categoryName}
                                </Badge>
                              )}
                              
                              <h2 className="text-xl font-semibold text-foreground mb-3 line-clamp-2 group-hover:text-primary transition-colors font-bengali">
                                {post.title}
                              </h2>
                              <p className="text-muted-foreground text-sm mb-4 line-clamp-3">
                                {post.excerpt || post.content.substring(0, 150) + "..."}
                              </p>

                              {/* Tags */}
                              {postTagList.length > 0 && (
                                <div className="flex flex-wrap gap-1 mb-4">
                                  {postTagList.slice(0, 3).map(tag => (
                                    <Badge key={tag.id} variant="outline" className="text-xs">
                                      {tag.name}
                                    </Badge>
                                  ))}
                                </div>
                              )}

                              {/* Meta */}
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                  <Calendar className="w-3 h-3" />
                                  {formatDate(post.published_at || post.created_at)}
                                </div>
                                <span className="text-primary text-sm font-medium flex items-center gap-1 group-hover:gap-2 transition-all">
                                  পড়ুন
                                  <ArrowRight className="w-4 h-4" />
                                </span>
                              </div>
                            </div>
                          </article>
                        </Link>
                      );
                  })}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-12">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="w-4 h-4" />
                      পূর্ববর্তী
                    </Button>
                    
                    <div className="flex items-center gap-1">
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                        <Button
                          key={page}
                          variant={currentPage === page ? "default" : "outline"}
                          size="sm"
                          onClick={() => setCurrentPage(page)}
                          className="w-10"
                        >
                          {page}
                        </Button>
                      ))}
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                    >
                      পরবর্তী
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
};

export default Blog;
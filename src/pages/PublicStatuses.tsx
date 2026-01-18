import { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { MessageSquare, Calendar, Sparkles, Quote, ChevronLeft, ChevronRight, Copy, Check, Heart } from "lucide-react";

interface PublishedStatus {
  id: string;
  content: string;
  platform: string | null;
  mood: string | null;
  published_at: string | null;
  created_at: string;
  user_id: string;
  profile?: {
    display_name: string | null;
    avatar_url: string | null;
  } | null;
}

const ITEMS_PER_PAGE = 12;

const PublicStatuses = () => {
  const { toast } = useToast();
  const [statuses, setStatuses] = useState<PublishedStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (content: string, id: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      toast({
        title: "কপি হয়েছে! ✨",
        description: "স্ট্যাটাস ক্লিপবোর্ডে কপি করা হয়েছে",
      });
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      toast({
        title: "কপি ব্যর্থ",
        description: "দুঃখিত, কপি করা সম্ভব হয়নি",
        variant: "destructive",
      });
    }
  };

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

  useEffect(() => {
    fetchPublishedStatuses();
  }, [currentPage]);

  const fetchPublishedStatuses = async () => {
    setLoading(true);
    try {
      // Get total count first
      const { count, error: countError } = await supabase
        .from("user_statuses")
        .select("*", { count: "exact", head: true })
        .eq("is_published", true);

      if (countError) throw countError;
      setTotalCount(count || 0);

      // Fetch paginated statuses
      const from = (currentPage - 1) * ITEMS_PER_PAGE;
      const to = from + ITEMS_PER_PAGE - 1;

      const { data: statusData, error: statusError } = await supabase
        .from("user_statuses")
        .select("*")
        .eq("is_published", true)
        .order("published_at", { ascending: false })
        .range(from, to);

      if (statusError) throw statusError;

      // Fetch profiles for each unique user_id
      const userIds = [...new Set(statusData?.map((s) => s.user_id) || [])];

      let profilesMap: Record<string, { display_name: string | null; avatar_url: string | null }> = {};

      if (userIds.length > 0) {
        const { data: profilesData } = await supabase
          .from("profiles")
          .select("user_id, display_name, avatar_url")
          .in("user_id", userIds);

        profilesData?.forEach((p) => {
          profilesMap[p.user_id] = {
            display_name: p.display_name,
            avatar_url: p.avatar_url,
          };
        });
      }

      // Combine data
      const combinedData: PublishedStatus[] = (statusData || []).map((status) => ({
        ...status,
        profile: profilesMap[status.user_id] || null,
      }));

      setStatuses(combinedData);
    } catch (error) {
      console.error("Error fetching statuses:", error);
    } finally {
      setLoading(false);
    }
  };

  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const showPages = 5;

    if (totalPages <= showPages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= 4; i++) pages.push(i);
        pages.push("...");
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1);
        pages.push("...");
        for (let i = totalPages - 3; i <= totalPages; i++) pages.push(i);
      } else {
        pages.push(1);
        pages.push("...");
        for (let i = currentPage - 1; i <= currentPage + 1; i++) pages.push(i);
        pages.push("...");
        pages.push(totalPages);
      }
    }
    return pages;
  };

  const getInitials = (name: string | null) => {
    if (!name) return "U";
    return name
      .split(" ")
      .map((word) => word[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "";
    return new Date(dateString).toLocaleDateString("bn-BD", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <>
      <Helmet prioritizeSeoTags>
        <title>ইউজার স্ট্যাটাস - Bio Caption Bangla</title>
        <meta
          name="description"
          content="আমাদের ইউজারদের তৈরি করা সেরা বায়ো, ক্যাপশন এবং স্ট্যাটাস দেখুন। বিভিন্ন সোশ্যাল মিডিয়া প্ল্যাটফর্মের জন্য অনুপ্রেরণামূলক কনটেন্ট।"
        />
        <meta name="keywords" content="বাংলা স্ট্যাটাস, ফেসবুক বায়ো, ইনস্টাগ্রাম ক্যাপশন, ট্রেন্ডিং স্ট্যাটাস" />
        <link rel="canonical" href="https://biocaptionbangla.com/statuses" />

        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://biocaptionbangla.com/statuses" />
        <meta property="og:title" content="ট্রেন্ডিং স্ট্যাটাস - Bio Caption Bangla" />
        <meta property="og:description" content="আমাদের ইউজারদের তৈরি করা সেরা বায়ো, ক্যাপশন এবং স্ট্যাটাস দেখুন।" />
        <meta property="og:image" content="https://biocaptionbangla.com/og-image.png" />
        <meta property="og:locale" content="bn_BD" />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="ট্রেন্ডিং স্ট্যাটাস - Bio Caption Bangla" />
        <meta name="twitter:description" content="ইউজারদের তৈরি করা সেরা স্ট্যাটাস দেখুন" />
        <meta name="twitter:image" content="https://biocaptionbangla.com/og-image.png" />
      </Helmet>

      <div className="min-h-screen bg-background">
        <Navbar />

        {/* Hero Section */}
        <section className="relative py-20 md:py-32 lg:py-40 overflow-hidden">
          {/* Beautiful Background */}
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-accent/10" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/20 via-transparent to-transparent" />

          {/* Animated Decorative Elements */}
          <div className="absolute top-10 left-5 md:top-20 md:left-10 w-40 h-40 md:w-72 md:h-72 bg-gradient-to-br from-primary/30 to-accent/20 rounded-full blur-3xl animate-pulse" />
          <div
            className="absolute bottom-10 right-5 md:bottom-10 md:right-10 w-48 h-48 md:w-96 md:h-96 bg-gradient-to-tr from-secondary/30 to-primary/20 rounded-full blur-3xl animate-pulse"
            style={{ animationDelay: "1s" }}
          />
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 md:w-[500px] md:h-[500px] bg-gradient-to-r from-primary/10 via-accent/10 to-secondary/10 rounded-full blur-3xl animate-pulse"
            style={{ animationDelay: "0.5s" }}
          />

          {/* Floating decorative shapes */}
          <div className="absolute top-20 right-1/4 w-4 h-4 md:w-6 md:h-6 bg-primary/40 rounded-full animate-bounce-soft" />
          <div
            className="absolute bottom-32 left-1/4 w-3 h-3 md:w-5 md:h-5 bg-accent/50 rounded-full animate-bounce-soft"
            style={{ animationDelay: "0.3s" }}
          />
          <div
            className="absolute top-1/3 right-10 w-2 h-2 md:w-4 md:h-4 bg-secondary/60 rounded-full animate-bounce-soft"
            style={{ animationDelay: "0.6s" }}
          />

          <div className="container mx-auto px-4 sm:px-6 relative z-10 text-center">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-primary/20 to-accent/20 border border-primary/30 mb-8 shadow-lg shadow-primary/10 backdrop-blur-sm animate-fade-in">
              <Sparkles className="w-4 h-4 md:w-5 md:h-5 text-primary animate-pulse" />
              <span className="text-sm md:text-base font-semibold text-primary font-bengali-modern tracking-wide">
                ইউজার স্ট্যাটাস
              </span>
              <Sparkles
                className="w-4 h-4 md:w-5 md:h-5 text-primary animate-pulse"
                style={{ animationDelay: "0.5s" }}
              />
            </div>

            {/* Main Heading with Beautiful Typography */}
            <h1
              className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold mb-6 md:mb-8 animate-fade-in"
              style={{ animationDelay: "0.1s" }}
            >
              <span className="font-bengali-serif text-foreground block mb-2">ট্রেন্ডিং</span>
              <span className="relative inline-block">
                <span className="font-bengali-serif bg-gradient-to-r from-primary via-accent to-primary bg-[length:200%_auto] bg-clip-text text-transparent animate-shimmer">
                  স্ট্যাটাস
                </span>
                {/* Decorative underline */}
                <svg
                  className="absolute -bottom-2 md:-bottom-4 left-0 w-full h-3 md:h-4"
                  viewBox="0 0 200 10"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M0,5 Q50,0 100,5 T200,5"
                    fill="none"
                    stroke="url(#gradient)"
                    strokeWidth="3"
                    className="animate-pulse"
                  />
                  <defs>
                    <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="hsl(var(--primary))" />
                      <stop offset="50%" stopColor="hsl(var(--accent))" />
                      <stop offset="100%" stopColor="hsl(var(--primary))" />
                    </linearGradient>
                  </defs>
                </svg>
              </span>
            </h1>

            {/* Subtitle */}
            <p
              className="text-base sm:text-lg md:text-xl lg:text-2xl text-muted-foreground max-w-3xl mx-auto font-bengali-modern leading-relaxed animate-fade-in px-4"
              style={{ animationDelay: "0.2s" }}
            >
              আমাদের ইউজারদের তৈরি করা <span className="text-primary font-semibold">সেরা বায়ো</span>,{" "}
              <span className="text-accent font-semibold">ক্যাপশন</span> এবং{" "}
              <span className="text-primary font-semibold">স্ট্যাটাস</span> দেখুন
            </p>

            {/* Stats or decorative elements */}
            <div
              className="flex flex-wrap items-center justify-center gap-6 md:gap-10 mt-10 md:mt-14 animate-fade-in"
              style={{ animationDelay: "0.3s" }}
            >
              <div className="flex items-center gap-2 text-muted-foreground">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-sm md:text-base font-bengali-modern">লাইভ আপডেট</span>
              </div>
              <div className="hidden sm:block w-px h-6 bg-border" />
              <div className="flex items-center gap-2 text-muted-foreground">
                <MessageSquare className="w-4 h-4 text-primary" />
                <span className="text-sm md:text-base font-bengali-modern">{totalCount}+ স্ট্যাটাস</span>
              </div>
              <div className="hidden sm:block w-px h-6 bg-border" />
              <div className="flex items-center gap-2 text-muted-foreground">
                <Heart className="w-4 h-4 text-red-500 animate-pulse" />
                <span className="text-sm md:text-base font-bengali-modern">সেরা কালেকশন</span>
              </div>
            </div>
          </div>
        </section>

        {/* Statuses Grid */}
        <section className="py-12 md:py-16">
          <div className="container mx-auto px-4">
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => (
                  <Card key={i} className="overflow-hidden">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-3 mb-4">
                        <Skeleton className="w-10 h-10 rounded-full" />
                        <div className="space-y-2">
                          <Skeleton className="h-4 w-24" />
                          <Skeleton className="h-3 w-16" />
                        </div>
                      </div>
                      <Skeleton className="h-20 w-full" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : statuses.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-20 h-20 rounded-full bg-secondary/50 flex items-center justify-center mx-auto mb-6">
                  <MessageSquare className="w-10 h-10 text-muted-foreground" />
                </div>
                <h2 className="text-xl font-semibold text-foreground mb-2 font-bengali">এখনো কোনো স্ট্যাটাস নেই</h2>
                <p className="text-muted-foreground">শীঘ্রই আমাদের ইউজারদের স্ট্যাটাস এখানে দেখা যাবে</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {statuses.map((status, index) => (
                  <Card
                    key={status.id}
                    className="group relative overflow-hidden border-border/50 hover:border-primary/50 transition-all duration-500 hover:shadow-xl hover:shadow-primary/10 hover:-translate-y-1 bg-gradient-to-br from-card via-card to-primary/5 animate-fade-in"
                    style={{ animationDelay: `${index * 0.1}s` }}
                  >
                    {/* Decorative gradient overlay */}
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/0 via-transparent to-secondary/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                    {/* Platform indicator strip */}
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-accent to-secondary" />

                    <CardContent className="p-6 relative z-10">
                      {/* User Info */}
                      <div className="flex items-center gap-3 mb-4">
                        <div className="relative">
                          <Avatar className="w-12 h-12 border-2 border-primary/30 shadow-lg group-hover:border-primary/60 transition-colors">
                            <AvatarImage src={status.profile?.avatar_url || undefined} />
                            <AvatarFallback className="bg-gradient-to-br from-primary/20 to-secondary/20 text-primary font-semibold">
                              {getInitials(status.profile?.display_name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-card" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                            {status.profile?.display_name || "Anonymous"}
                          </p>
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Calendar className="w-3 h-3" />
                            <span>{formatDate(status.published_at)}</span>
                          </div>
                        </div>
                      </div>

                      {/* Badges */}
                      {(status.platform || status.mood) && (
                        <div className="flex flex-wrap gap-2 mb-4">
                          {status.platform && (
                            <Badge
                              variant="outline"
                              className="text-xs bg-primary/10 border-primary/30 text-primary hover:bg-primary/20 transition-colors"
                            >
                              <Heart className="w-3 h-3 mr-1" />
                              {status.platform}
                            </Badge>
                          )}
                          {status.mood && (
                            <Badge
                              variant="secondary"
                              className="text-xs bg-secondary/50 hover:bg-secondary/70 transition-colors"
                            >
                              ✨ {status.mood}
                            </Badge>
                          )}
                        </div>
                      )}

                      {/* Content */}
                      <div className="relative bg-muted/30 rounded-xl p-4 border border-border/50 group-hover:border-primary/20 transition-colors">
                        <Quote className="absolute -top-2 -left-2 w-8 h-8 text-primary/30 group-hover:text-primary/50 transition-colors" />
                        <p className="text-foreground leading-relaxed whitespace-pre-wrap font-bengali text-[15px] pl-4">
                          {status.content}
                        </p>
                        <Quote className="absolute -bottom-2 -right-2 w-8 h-8 text-primary/30 rotate-180 group-hover:text-primary/50 transition-colors" />
                      </div>

                      {/* Copy Button */}
                      <div className="mt-4 flex justify-end">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCopy(status.content, status.id)}
                          className={`gap-2 transition-all duration-300 ${
                            copiedId === status.id
                              ? "bg-green-500/10 border-green-500/50 text-green-600 hover:bg-green-500/20"
                              : "hover:bg-primary/10 hover:border-primary/50 hover:text-primary"
                          }`}
                        >
                          {copiedId === status.id ? (
                            <>
                              <Check className="w-4 h-4" />
                              কপি হয়েছে!
                            </>
                          ) : (
                            <>
                              <Copy className="w-4 h-4" />
                              কপি করুন
                            </>
                          )}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Pagination */}
            {!loading && totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-12">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="gap-1"
                >
                  <ChevronLeft className="w-4 h-4" />
                  পূর্ববর্তী
                </Button>

                <div className="flex items-center gap-1">
                  {getPageNumbers().map((page, index) =>
                    typeof page === "number" ? (
                      <Button
                        key={index}
                        variant={currentPage === page ? "default" : "outline"}
                        size="sm"
                        onClick={() => goToPage(page)}
                        className="w-10 h-10"
                      >
                        {page}
                      </Button>
                    ) : (
                      <span key={index} className="px-2 text-muted-foreground">
                        {page}
                      </span>
                    ),
                  )}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="gap-1"
                >
                  পরবর্তী
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            )}

            {/* Status count info */}
            {!loading && totalCount > 0 && (
              <p className="text-center text-sm text-muted-foreground mt-6">
                মোট {totalCount}টি স্ট্যাটাসের মধ্যে {(currentPage - 1) * ITEMS_PER_PAGE + 1} -{" "}
                {Math.min(currentPage * ITEMS_PER_PAGE, totalCount)} দেখানো হচ্ছে
              </p>
            )}
          </div>
        </section>

        <Footer />
      </div>
    </>
  );
};

export default PublicStatuses;

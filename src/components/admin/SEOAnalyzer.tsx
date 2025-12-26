import { useState, useEffect, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { 
  CheckCircle, XCircle, AlertCircle, Search, 
  FileText, Type, Link2, Image as ImageIcon 
} from "lucide-react";
import DOMPurify from "dompurify";

interface SEOAnalyzerProps {
  title: string;
  content: string;
  excerpt: string;
  featuredImage: string | null;
  metaTitle: string;
  metaDescription: string;
  focusKeyword: string;
  onMetaTitleChange: (value: string) => void;
  onMetaDescriptionChange: (value: string) => void;
  onFocusKeywordChange: (value: string) => void;
  onScoreChange: (score: number) => void;
}

interface SEOCheck {
  id: string;
  label: string;
  status: "good" | "warning" | "bad";
  message: string;
}

const SEOAnalyzer = ({
  title,
  content,
  excerpt,
  featuredImage,
  metaTitle,
  metaDescription,
  focusKeyword,
  onMetaTitleChange,
  onMetaDescriptionChange,
  onFocusKeywordChange,
  onScoreChange,
}: SEOAnalyzerProps) => {
  const [isExpanded, setIsExpanded] = useState(true);

  // Strip HTML tags from content for analysis (with sanitization)
  const plainContent = useMemo(() => {
    // Sanitize first to prevent XSS when parsing HTML
    const sanitizedContent = DOMPurify.sanitize(content);
    const div = document.createElement("div");
    div.innerHTML = sanitizedContent;
    return div.textContent || div.innerText || "";
  }, [content]);

  // Word count
  const wordCount = useMemo(() => {
    return plainContent.trim().split(/\s+/).filter(word => word.length > 0).length;
  }, [plainContent]);

  // SEO Checks
  const seoChecks = useMemo<SEOCheck[]>(() => {
    const checks: SEOCheck[] = [];
    const keyword = focusKeyword.toLowerCase().trim();
    const titleLower = title.toLowerCase();
    const contentLower = plainContent.toLowerCase();
    const metaTitleLower = metaTitle.toLowerCase();
    const metaDescLower = metaDescription.toLowerCase();

    // Focus Keyword Check
    if (!keyword) {
      checks.push({
        id: "focus-keyword",
        label: "ফোকাস কীওয়ার্ড",
        status: "bad",
        message: "ফোকাস কীওয়ার্ড সেট করুন",
      });
    } else {
      checks.push({
        id: "focus-keyword",
        label: "ফোকাস কীওয়ার্ড",
        status: "good",
        message: `কীওয়ার্ড: "${focusKeyword}"`,
      });
    }

    // Title contains keyword
    if (keyword && titleLower.includes(keyword)) {
      checks.push({
        id: "title-keyword",
        label: "শিরোনামে কীওয়ার্ড",
        status: "good",
        message: "শিরোনামে কীওয়ার্ড আছে",
      });
    } else if (keyword) {
      checks.push({
        id: "title-keyword",
        label: "শিরোনামে কীওয়ার্ড",
        status: "bad",
        message: "শিরোনামে কীওয়ার্ড যোগ করুন",
      });
    }

    // Meta Title
    if (!metaTitle) {
      checks.push({
        id: "meta-title",
        label: "মেটা টাইটেল",
        status: "bad",
        message: "মেটা টাইটেল লিখুন",
      });
    } else if (metaTitle.length < 30) {
      checks.push({
        id: "meta-title",
        label: "মেটা টাইটেল",
        status: "warning",
        message: `খুব ছোট (${metaTitle.length}/60 অক্ষর)`,
      });
    } else if (metaTitle.length > 60) {
      checks.push({
        id: "meta-title",
        label: "মেটা টাইটেল",
        status: "warning",
        message: `বেশি লম্বা (${metaTitle.length}/60 অক্ষর)`,
      });
    } else {
      checks.push({
        id: "meta-title",
        label: "মেটা টাইটেল",
        status: "good",
        message: `সঠিক দৈর্ঘ্য (${metaTitle.length}/60 অক্ষর)`,
      });
    }

    // Meta Title contains keyword
    if (keyword && metaTitleLower.includes(keyword)) {
      checks.push({
        id: "meta-title-keyword",
        label: "মেটা টাইটেলে কীওয়ার্ড",
        status: "good",
        message: "মেটা টাইটেলে কীওয়ার্ড আছে",
      });
    } else if (keyword && metaTitle) {
      checks.push({
        id: "meta-title-keyword",
        label: "মেটা টাইটেলে কীওয়ার্ড",
        status: "warning",
        message: "মেটা টাইটেলে কীওয়ার্ড যোগ করুন",
      });
    }

    // Meta Description
    if (!metaDescription) {
      checks.push({
        id: "meta-description",
        label: "মেটা ডেসক্রিপশন",
        status: "bad",
        message: "মেটা ডেসক্রিপশন লিখুন",
      });
    } else if (metaDescription.length < 120) {
      checks.push({
        id: "meta-description",
        label: "মেটা ডেসক্রিপশন",
        status: "warning",
        message: `খুব ছোট (${metaDescription.length}/160 অক্ষর)`,
      });
    } else if (metaDescription.length > 160) {
      checks.push({
        id: "meta-description",
        label: "মেটা ডেসক্রিপশন",
        status: "warning",
        message: `বেশি লম্বা (${metaDescription.length}/160 অক্ষর)`,
      });
    } else {
      checks.push({
        id: "meta-description",
        label: "মেটা ডেসক্রিপশন",
        status: "good",
        message: `সঠিক দৈর্ঘ্য (${metaDescription.length}/160 অক্ষর)`,
      });
    }

    // Meta Description contains keyword
    if (keyword && metaDescLower.includes(keyword)) {
      checks.push({
        id: "meta-desc-keyword",
        label: "মেটা ডেসক্রিপশনে কীওয়ার্ড",
        status: "good",
        message: "মেটা ডেসক্রিপশনে কীওয়ার্ড আছে",
      });
    } else if (keyword && metaDescription) {
      checks.push({
        id: "meta-desc-keyword",
        label: "মেটা ডেসক্রিপশনে কীওয়ার্ড",
        status: "warning",
        message: "মেটা ডেসক্রিপশনে কীওয়ার্ড যোগ করুন",
      });
    }

    // Content length
    if (wordCount < 100) {
      checks.push({
        id: "content-length",
        label: "কন্টেন্ট দৈর্ঘ্য",
        status: "bad",
        message: `খুব কম (${wordCount} শব্দ, কমপক্ষে ৩০০ দিন)`,
      });
    } else if (wordCount < 300) {
      checks.push({
        id: "content-length",
        label: "কন্টেন্ট দৈর্ঘ্য",
        status: "warning",
        message: `${wordCount} শব্দ (৩০০+ ভালো)`,
      });
    } else {
      checks.push({
        id: "content-length",
        label: "কন্টেন্ট দৈর্ঘ্য",
        status: "good",
        message: `${wordCount} শব্দ - দারুণ!`,
      });
    }

    // Keyword in content
    if (keyword) {
      const keywordCount = (contentLower.match(new RegExp(keyword, "g")) || []).length;
      const keywordDensity = ((keywordCount / wordCount) * 100).toFixed(1);
      
      if (keywordCount === 0) {
        checks.push({
          id: "content-keyword",
          label: "কন্টেন্টে কীওয়ার্ড",
          status: "bad",
          message: "কন্টেন্টে কীওয়ার্ড নেই",
        });
      } else if (parseFloat(keywordDensity) < 0.5) {
        checks.push({
          id: "content-keyword",
          label: "কন্টেন্টে কীওয়ার্ড",
          status: "warning",
          message: `${keywordCount} বার (${keywordDensity}%) - আরো বাড়ান`,
        });
      } else if (parseFloat(keywordDensity) > 3) {
        checks.push({
          id: "content-keyword",
          label: "কন্টেন্টে কীওয়ার্ড",
          status: "warning",
          message: `${keywordCount} বার (${keywordDensity}%) - অতিরিক্ত`,
        });
      } else {
        checks.push({
          id: "content-keyword",
          label: "কন্টেন্টে কীওয়ার্ড",
          status: "good",
          message: `${keywordCount} বার (${keywordDensity}%) - ভালো!`,
        });
      }
    }

    // Featured Image
    if (featuredImage) {
      checks.push({
        id: "featured-image",
        label: "ফিচার্ড ইমেজ",
        status: "good",
        message: "ফিচার্ড ইমেজ সেট আছে",
      });
    } else {
      checks.push({
        id: "featured-image",
        label: "ফিচার্ড ইমেজ",
        status: "warning",
        message: "ফিচার্ড ইমেজ যোগ করুন",
      });
    }

    // Internal/External Links check
    const linkCount = (content.match(/<a /gi) || []).length;
    if (linkCount > 0) {
      checks.push({
        id: "links",
        label: "লিংক",
        status: "good",
        message: `${linkCount}টি লিংক আছে`,
      });
    } else {
      checks.push({
        id: "links",
        label: "লিংক",
        status: "warning",
        message: "কন্টেন্টে লিংক যোগ করুন",
      });
    }

    // Excerpt check
    if (excerpt && excerpt.length >= 50) {
      checks.push({
        id: "excerpt",
        label: "এক্সার্প্ট",
        status: "good",
        message: "এক্সার্প্ট সেট আছে",
      });
    } else if (excerpt) {
      checks.push({
        id: "excerpt",
        label: "এক্সার্প্ট",
        status: "warning",
        message: "এক্সার্প্ট আরো বড় করুন",
      });
    } else {
      checks.push({
        id: "excerpt",
        label: "এক্সার্প্ট",
        status: "warning",
        message: "এক্সার্প্ট লিখুন",
      });
    }

    return checks;
  }, [title, plainContent, excerpt, featuredImage, metaTitle, metaDescription, focusKeyword, content, wordCount]);

  // Calculate SEO Score
  const seoScore = useMemo(() => {
    const goodCount = seoChecks.filter((c) => c.status === "good").length;
    const warningCount = seoChecks.filter((c) => c.status === "warning").length;
    const totalChecks = seoChecks.length;
    
    if (totalChecks === 0) return 0;
    
    const score = Math.round(((goodCount * 1 + warningCount * 0.5) / totalChecks) * 100);
    return Math.min(score, 100);
  }, [seoChecks]);

  useEffect(() => {
    onScoreChange(seoScore);
  }, [seoScore, onScoreChange]);

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-500";
    if (score >= 50) return "text-yellow-500";
    return "text-red-500";
  };

  const getScoreLabel = (score: number) => {
    if (score >= 80) return "দারুণ!";
    if (score >= 50) return "ভালো";
    return "উন্নতি দরকার";
  };

  const getProgressColor = (score: number) => {
    if (score >= 80) return "bg-green-500";
    if (score >= 50) return "bg-yellow-500";
    return "bg-red-500";
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "good":
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "warning":
        return <AlertCircle className="w-4 h-4 text-yellow-500" />;
      case "bad":
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return null;
    }
  };

  return (
    <div className="bg-card border border-border rounded-lg overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-4 py-3 flex items-center justify-between bg-secondary/30 hover:bg-secondary/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <Search className="w-5 h-5 text-primary" />
          <span className="font-medium text-foreground font-bengali">SEO বিশ্লেষণ</span>
        </div>
        <div className="flex items-center gap-3">
          <div className={`text-lg font-bold ${getScoreColor(seoScore)}`}>
            {seoScore}/100
          </div>
          <Badge 
            variant={seoScore >= 80 ? "default" : seoScore >= 50 ? "secondary" : "destructive"}
          >
            {getScoreLabel(seoScore)}
          </Badge>
        </div>
      </button>

      {isExpanded && (
        <div className="p-4 space-y-6">
          {/* Score Progress */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">SEO স্কোর</span>
              <span className={`font-medium ${getScoreColor(seoScore)}`}>{seoScore}%</span>
            </div>
            <div className="h-2 bg-secondary rounded-full overflow-hidden">
              <div 
                className={`h-full transition-all duration-500 ${getProgressColor(seoScore)}`}
                style={{ width: `${seoScore}%` }}
              />
            </div>
          </div>

          {/* SEO Fields */}
          <div className="space-y-4">
            <div>
              <Label className="flex items-center gap-2">
                <Search className="w-4 h-4" />
                ফোকাস কীওয়ার্ড
              </Label>
              <Input
                value={focusKeyword}
                onChange={(e) => onFocusKeywordChange(e.target.value)}
                placeholder="যেমন: ফেসবুক বায়ো, ইনস্টাগ্রাম ক্যাপশন"
                className="mt-2"
              />
              <p className="text-xs text-muted-foreground mt-1">
                যে কীওয়ার্ডে আপনার পোস্ট র‍্যাংক করতে চান
              </p>
            </div>

            <div>
              <Label className="flex items-center gap-2">
                <Type className="w-4 h-4" />
                মেটা টাইটেল
                <span className={`text-xs ${metaTitle.length > 60 ? "text-red-500" : "text-muted-foreground"}`}>
                  ({metaTitle.length}/60)
                </span>
              </Label>
              <Input
                value={metaTitle}
                onChange={(e) => onMetaTitleChange(e.target.value)}
                placeholder="গুগলে দেখাবে এমন টাইটেল"
                className="mt-2"
              />
            </div>

            <div>
              <Label className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                মেটা ডেসক্রিপশন
                <span className={`text-xs ${metaDescription.length > 160 ? "text-red-500" : "text-muted-foreground"}`}>
                  ({metaDescription.length}/160)
                </span>
              </Label>
              <Textarea
                value={metaDescription}
                onChange={(e) => onMetaDescriptionChange(e.target.value)}
                placeholder="গুগল সার্চে দেখাবে এমন বিবরণ"
                className="mt-2 min-h-[80px]"
              />
            </div>
          </div>

          {/* Google Preview */}
          <div className="p-4 bg-secondary/30 rounded-lg space-y-1">
            <p className="text-xs text-muted-foreground mb-2">গুগল প্রিভিউ:</p>
            <p className="text-blue-600 text-lg hover:underline cursor-pointer line-clamp-1">
              {metaTitle || title || "আপনার টাইটেল এখানে দেখাবে"}
            </p>
            <p className="text-green-700 text-sm">
              biocaptionbangla.com/blog/your-post-slug
            </p>
            <p className="text-sm text-muted-foreground line-clamp-2">
              {metaDescription || excerpt || "আপনার মেটা ডেসক্রিপশন এখানে দেখাবে। এটি গুগল সার্চ রেজাল্টে দেখাবে।"}
            </p>
          </div>

          {/* SEO Checks */}
          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">SEO চেকলিস্ট:</p>
            <div className="space-y-1">
              {seoChecks.map((check) => (
                <div
                  key={check.id}
                  className="flex items-center gap-2 py-1.5 px-2 rounded hover:bg-secondary/30"
                >
                  {getStatusIcon(check.status)}
                  <span className="text-sm text-foreground flex-1">{check.label}</span>
                  <span className="text-xs text-muted-foreground">{check.message}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SEOAnalyzer;

import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import AdvancedEditor from "@/components/admin/AdvancedEditor";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useAutoSave } from "@/hooks/useAutoSave";
import { Helmet } from "react-helmet-async";
import { 
  Plus, Edit, Trash2, Eye, LogOut, Save, X, 
  FileText, CheckCircle, Clock, ArrowLeft, Image, RotateCcw, Bell
} from "lucide-react";
import CategoryManager from "@/components/admin/CategoryManager";
import TagManager from "@/components/admin/TagManager";
import CommentManager from "@/components/admin/CommentManager";
import ReactionAnalytics from "@/components/admin/ReactionAnalytics";
import SEOAnalyzer from "@/components/admin/SEOAnalyzer";
import UserStatusManager from "@/components/admin/UserStatusManager";
import ImageGenerationSettings from "@/components/admin/ImageGenerationSettings";
import AIProviderSettings from "@/components/admin/AIProviderSettings";
import UserManagement from "@/components/admin/UserManagement";
import DataBackupRestore from "@/components/admin/DataBackupRestore";
import FallbackBioManager from "@/components/admin/FallbackBioManager";
import FallbackAnalytics from "@/components/admin/FallbackAnalytics";
import { FallbackImageManager } from "@/components/admin/FallbackImageManager";
import { FontManager } from "@/components/admin/FontManager";
import { PlatformMoodManager } from "@/components/admin/PlatformMoodManager";
import StatOffsetManager from "@/components/admin/StatOffsetManager";
import GeneralSettings from "@/components/admin/GeneralSettings";
import FooterSettings from "@/components/admin/FooterSettings";
import NewsletterManager from "@/components/admin/NewsletterManager";
import PushNotificationManager from "@/components/admin/PushNotificationManager";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

interface Post {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string | null;
  featured_image: string | null;
  status: string;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  category_id: string | null;
  meta_title: string | null;
  meta_description: string | null;
  focus_keyword: string | null;
  seo_score: number | null;
  show_toc: boolean;
}

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface Tag {
  id: string;
  name: string;
  slug: string;
}

const Admin = () => {
  const { user, loading, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [posts, setPosts] = useState<Post[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [status, setStatus] = useState<"draft" | "published">("draft");
  const [categoryId, setCategoryId] = useState<string>("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [featuredImage, setFeaturedImage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [customSlug, setCustomSlug] = useState("");
  
  // SEO Fields
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [focusKeyword, setFocusKeyword] = useState("");
  const [seoScore, setSeoScore] = useState(0);
  const [showToc, setShowToc] = useState(false);
  const [sendPushOnPublish, setSendPushOnPublish] = useState(false);

  // Auto-save
  const draftData = { title, content, excerpt, customSlug, metaTitle, metaDescription, focusKeyword };
  const { lastSaved, loadDraft, clearDraft } = useAutoSave({
    data: draftData,
    key: editingPost?.id || "new_post",
    delay: 5000,
  });

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user && isAdmin) {
      fetchPosts();
      fetchCategories();
      fetchTags();
    }
  }, [user, isAdmin]);

  const fetchPosts = async () => {
    try {
      const { data, error } = await supabase
        .from("posts")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setPosts(data || []);
    } catch (error) {
      console.error("Error fetching posts:", error);
    } finally {
      setLoadingPosts(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("name");

      if (error) throw error;
      setCategories(data || []);
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  };

  const fetchTags = async () => {
    try {
      const { data, error } = await supabase
        .from("tags")
        .select("*")
        .order("name");

      if (error) throw error;
      setTags(data || []);
    } catch (error) {
      console.error("Error fetching tags:", error);
    }
  };

  const fetchPostTags = async (postId: string) => {
    try {
      const { data, error } = await supabase
        .from("post_tags")
        .select("tag_id")
        .eq("post_id", postId);

      if (error) throw error;
      return data?.map(pt => pt.tag_id) || [];
    } catch (error) {
      console.error("Error fetching post tags:", error);
      return [];
    }
  };

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[^a-zA-Z0-9\u0980-\u09FF\s]/g, "")
      .replace(/\s+/g, "-")
      .substring(0, 100);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Basic client-side guardrails (storage policies should still enforce this server-side)
    if (!file.type.startsWith("image/")) {
      toast({
        title: "সমস্যা হয়েছে",
        description: "শুধুমাত্র ছবি আপলোড করা যাবে",
        variant: "destructive",
      });
      return;
    }

    const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB
    if (file.size > MAX_IMAGE_BYTES) {
      toast({
        title: "ফাইল বড় হয়ে গেছে",
        description: "অনুগ্রহ করে ৫MB-এর কম ছবি আপলোড করুন",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);

    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${Date.now()}.${fileExt}`;
      const filePath = `featured/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("blog-images")
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("blog-images")
        .getPublicUrl(filePath);

      setFeaturedImage(urlData.publicUrl);

      toast({
        title: "সফল!",
        description: "ছবি আপলোড হয়েছে",
      });
    } catch (error) {
      console.error("Error uploading image:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "ছবি আপলোড করতে সমস্যা হয়েছে",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleRestoreDraft = () => {
    const draft = loadDraft();
    if (draft) {
      setTitle(draft.title || "");
      setContent(draft.content || "");
      setExcerpt(draft.excerpt || "");
      setCustomSlug(draft.customSlug || "");
      setMetaTitle(draft.metaTitle || "");
      setMetaDescription(draft.metaDescription || "");
      setFocusKeyword(draft.focusKeyword || "");
      toast({
        title: "ড্রাফট পুনরুদ্ধার হয়েছে",
        description: "আপনার সর্বশেষ অসংরক্ষিত কাজ ফিরিয়ে আনা হয়েছে",
      });
    }
  };

  const handleOpenDialog = async (post?: Post) => {
    if (post) {
      setEditingPost(post);
      setTitle(post.title);
      setContent(post.content);
      setExcerpt(post.excerpt || "");
      setStatus(post.status as "draft" | "published");
      setCategoryId(post.category_id || "");
      setFeaturedImage(post.featured_image);
      setCustomSlug(post.slug);
      setMetaTitle(post.meta_title || "");
      setMetaDescription(post.meta_description || "");
      setFocusKeyword(post.focus_keyword || "");
      setSeoScore(post.seo_score || 0);
      setShowToc(post.show_toc || false);
      const postTags = await fetchPostTags(post.id);
      setSelectedTags(postTags);
    } else {
      setEditingPost(null);
      setTitle("");
      setContent("");
      setExcerpt("");
      setStatus("draft");
      setCategoryId("");
      setSelectedTags([]);
      setFeaturedImage(null);
      setCustomSlug("");
      setMetaTitle("");
      setMetaDescription("");
      setFocusKeyword("");
      setSeoScore(0);
      setShowToc(false);
      
      // Check for saved draft
      const draft = loadDraft();
      if (draft && (draft.title || draft.content)) {
        toast({
          title: "ড্রাফট পাওয়া গেছে",
          description: "আপনার অসংরক্ষিত কাজ আছে। পুনরুদ্ধার করতে চান?",
          action: (
            <Button size="sm" variant="outline" onClick={handleRestoreDraft}>
              <RotateCcw className="w-3 h-3 mr-1" />
              পুনরুদ্ধার
            </Button>
          ),
        });
      }
    }
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingPost(null);
    setTitle("");
    setContent("");
    setExcerpt("");
    setStatus("draft");
    setCategoryId("");
    setSelectedTags([]);
    setFeaturedImage(null);
    setCustomSlug("");
    setMetaTitle("");
    setMetaDescription("");
    setFocusKeyword("");
    setSeoScore(0);
    setShowToc(false);
    setSendPushOnPublish(false);
  };
  
  const handleSeoScoreChange = useCallback((score: number) => {
    setSeoScore(score);
  }, []);

  const toggleTag = (tagId: string) => {
    setSelectedTags(prev =>
      prev.includes(tagId)
        ? prev.filter(id => id !== tagId)
        : [...prev, tagId]
    );
  };

  const handleSave = async () => {
    if (!title.trim() || !content.trim()) {
      toast({
        title: "সমস্যা হয়েছে",
        description: "শিরোনাম ও বিস্তারিত লিখুন",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);

    try {
      const finalSlug = customSlug.trim() 
        ? customSlug.trim().toLowerCase().replace(/[^a-zA-Z0-9\u0980-\u09FF-]/g, "-").replace(/-+/g, "-")
        : editingPost 
          ? editingPost.slug 
          : `${generateSlug(title)}-${Date.now()}`;
      
      const postData = {
        title: title.trim(),
        slug: finalSlug,
        content: content.trim(),
        excerpt: excerpt.trim() || null,
        status,
        published_at: status === "published" ? new Date().toISOString() : null,
        author_id: user?.id,
        category_id: categoryId || null,
        featured_image: featuredImage,
        meta_title: metaTitle.trim() || null,
        meta_description: metaDescription.trim() || null,
        focus_keyword: focusKeyword.trim() || null,
        seo_score: seoScore,
        show_toc: showToc,
      };

      let postId: string;

      if (editingPost) {
        const { error } = await supabase
          .from("posts")
          .update(postData)
          .eq("id", editingPost.id);

        if (error) throw error;
        postId = editingPost.id;

        await supabase
          .from("post_tags")
          .delete()
          .eq("post_id", postId);

        toast({
          title: "সফল!",
          description: "পোস্ট আপডেট হয়েছে",
        });
      } else {
        const { data, error } = await supabase
          .from("posts")
          .insert([postData])
          .select("id")
          .single();

        if (error) throw error;
        postId = data.id;

        toast({
          title: "সফল!",
          description: "নতুন পোস্ট তৈরি হয়েছে",
        });

        // Send push notification if enabled and post is published
        if (status === "published" && sendPushOnPublish) {
          try {
            const siteUrl = window.location.origin;
            await supabase.functions.invoke('send-push-notification', {
              body: {
                title: `নতুন পোস্ট: ${title.trim()}`,
                message: excerpt.trim() || title.trim(),
                url: `${siteUrl}/blog/${finalSlug}`,
                image: featuredImage || undefined,
              },
            });
            toast({
              title: "নোটিফিকেশন পাঠানো হয়েছে!",
              description: "সব সাবস্ক্রাইবারদের কাছে নোটিফিকেশন পাঠানো হয়েছে",
            });
          } catch (pushError) {
            console.error("Error sending push notification:", pushError);
          }
        }
      }

      if (selectedTags.length > 0) {
        const postTagsData = selectedTags.map(tagId => ({
          post_id: postId,
          tag_id: tagId,
        }));

        const { error: tagsError } = await supabase
          .from("post_tags")
          .insert(postTagsData);

        if (tagsError) console.error("Error saving tags:", tagsError);
      }

      // Clear draft after successful save
      clearDraft();
      
      handleCloseDialog();
      fetchPosts();
    } catch (error) {
      console.error("Error saving post:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "পোস্ট সেভ করতে সমস্যা হয়েছে",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (postId: string) => {
    if (!confirm("আপনি কি এই পোস্ট ডিলিট করতে চান?")) return;

    try {
      const { error } = await supabase
        .from("posts")
        .delete()
        .eq("id", postId);

      if (error) throw error;

      toast({
        title: "সফল!",
        description: "পোস্ট ডিলিট হয়েছে",
      });

      fetchPosts();
    } catch (error) {
      console.error("Error deleting post:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "পোস্ট ডিলিট করতে সমস্যা হয়েছে",
        variant: "destructive",
      });
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-muted-foreground">লোড হচ্ছে...</p>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-4">অ্যাক্সেস নেই</h1>
          <p className="text-muted-foreground mb-6">
            আপনার অ্যাডমিন অ্যাক্সেস নেই। যোগাযোগ করুন।
          </p>
          <Button onClick={() => navigate("/")} variant="outline">
            <ArrowLeft className="w-4 h-4" />
            হোমে ফিরে যান
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>অ্যাডমিন ড্যাশবোর্ড - Bio Caption Bangla</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="min-h-screen bg-background">
        {/* Header */}
        <header className="bg-card border-b border-border sticky top-0 z-50">
          <div className="container mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm" onClick={() => navigate("/")}>
                <ArrowLeft className="w-4 h-4" />
                হোম
              </Button>
              <h1 className="text-xl font-bold text-foreground font-bengali">
                অ্যাডমিন ড্যাশবোর্ড
              </h1>
            </div>
            <Button variant="outline" size="sm" onClick={handleSignOut}>
              <LogOut className="w-4 h-4" />
              লগআউট
            </Button>
          </div>
        </header>

        {/* Main Content */}
        <main className="container mx-auto px-4 py-8">
          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="bg-card rounded-xl border border-border p-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <FileText className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{posts.length}</p>
                  <p className="text-sm text-muted-foreground">মোট পোস্ট</p>
                </div>
              </div>
            </div>
            <div className="bg-card rounded-xl border border-border p-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg bg-green-500/10 flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-green-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">
                    {posts.filter(p => p.status === "published").length}
                  </p>
                  <p className="text-sm text-muted-foreground">পাবলিশড</p>
                </div>
              </div>
            </div>
            <div className="bg-card rounded-xl border border-border p-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg bg-yellow-500/10 flex items-center justify-center">
                  <Clock className="w-6 h-6 text-yellow-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">
                    {posts.filter(p => p.status === "draft").length}
                  </p>
                  <p className="text-sm text-muted-foreground">ড্রাফট</p>
                </div>
              </div>
            </div>
          </div>

          {/* ===== সবচেয়ে গুরুত্বপূর্ণ: পোস্ট ম্যানেজমেন্ট (উপরে) ===== */}
          {/* Posts Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
            <h2 className="text-lg sm:text-xl font-bold text-foreground font-bengali">📝 সব পোস্ট</h2>
            <Button variant="hero" size="sm" className="w-full sm:w-auto" onClick={() => handleOpenDialog()}>
              <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
              নতুন পোস্ট
            </Button>
          </div>

          {/* Posts List */}
          {loadingPosts ? (
            <p className="text-muted-foreground text-center py-12">লোড হচ্ছে...</p>
          ) : posts.length === 0 ? (
            <div className="text-center py-12 bg-card rounded-xl border border-border mb-8">
              <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">কোন পোস্ট নেই</p>
              <Button
                variant="hero"
                className="mt-4"
                onClick={() => handleOpenDialog()}
              >
                <Plus className="w-5 h-5" />
                প্রথম পোস্ট তৈরি করুন
              </Button>
            </div>
          ) : (
            <div className="bg-card rounded-xl border border-border overflow-hidden mb-8">
              {/* Mobile: Card View */}
              <div className="block lg:hidden divide-y divide-border">
                {posts.map((post) => {
                  const category = categories.find(c => c.id === post.category_id);
                  return (
                    <div key={post.id} className="p-4 space-y-3">
                      <div className="flex items-start gap-3">
                        {post.featured_image && (
                          <img 
                            src={post.featured_image} 
                            alt="" 
                            className="w-16 h-16 rounded-lg object-cover flex-shrink-0"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-foreground line-clamp-2 text-sm">{post.title}</p>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            {category && <Badge variant="secondary" className="text-xs">{category.name}</Badge>}
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                                post.status === "published"
                                  ? "bg-green-500/10 text-green-600"
                                  : "bg-yellow-500/10 text-yellow-600"
                              }`}
                            >
                              {post.status === "published" ? "পাবলিশড" : "ড্রাফট"}
                            </span>
                            <div 
                              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                                (post.seo_score || 0) >= 80 
                                  ? "bg-green-500/20 text-green-600" 
                                  : (post.seo_score || 0) >= 50 
                                  ? "bg-yellow-500/20 text-yellow-600" 
                                  : "bg-red-500/20 text-red-600"
                              }`}
                            >
                              {post.seo_score || 0}
                            </div>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            {new Date(post.created_at).toLocaleDateString("bn-BD")}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        <Button size="sm" variant="ghost" onClick={() => window.open(`/blog/${post.slug}`, "_blank")}>
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => handleOpenDialog(post)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => handleDelete(post.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
              
              {/* Desktop: Table View */}
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-secondary/50">
                    <tr>
                      <th className="text-left px-6 py-4 text-sm font-medium text-foreground">শিরোনাম</th>
                      <th className="text-left px-6 py-4 text-sm font-medium text-foreground">ক্যাটাগরি</th>
                      <th className="text-left px-6 py-4 text-sm font-medium text-foreground">SEO</th>
                      <th className="text-left px-6 py-4 text-sm font-medium text-foreground">স্ট্যাটাস</th>
                      <th className="text-left px-6 py-4 text-sm font-medium text-foreground">তারিখ</th>
                      <th className="text-right px-6 py-4 text-sm font-medium text-foreground">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {posts.map((post) => {
                      const category = categories.find(c => c.id === post.category_id);
                      return (
                        <tr key={post.id} className="hover:bg-secondary/30 transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              {post.featured_image && (
                                <img src={post.featured_image} alt="" className="w-10 h-10 rounded-lg object-cover" />
                              )}
                              <p className="font-medium text-foreground line-clamp-1">{post.title}</p>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            {category && <Badge variant="secondary">{category.name}</Badge>}
                          </td>
                          <td className="px-6 py-4">
                            <div 
                              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                                (post.seo_score || 0) >= 80 
                                  ? "bg-green-500/20 text-green-600" 
                                  : (post.seo_score || 0) >= 50 
                                  ? "bg-yellow-500/20 text-yellow-600" 
                                  : "bg-red-500/20 text-red-600"
                              }`}
                            >
                              {post.seo_score || 0}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                                post.status === "published"
                                  ? "bg-green-500/10 text-green-600"
                                  : "bg-yellow-500/10 text-yellow-600"
                              }`}
                            >
                              {post.status === "published" ? (
                                <><CheckCircle className="w-3 h-3" /> পাবলিশড</>
                              ) : (
                                <><Clock className="w-3 h-3" /> ড্রাফট</>
                              )}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-muted-foreground">
                            {new Date(post.created_at).toLocaleDateString("bn-BD")}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-end gap-2">
                              <Button size="sm" variant="ghost" onClick={() => window.open(`/blog/${post.slug}`, "_blank")}>
                                <Eye className="w-4 h-4" />
                              </Button>
                              <Button size="sm" variant="ghost" onClick={() => handleOpenDialog(post)}>
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => handleDelete(post.id)}>
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ===== গুরুত্বপূর্ণ: ক্যাটাগরি, ট্যাগ, কমেন্ট ম্যানেজমেন্ট ===== */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
            <CategoryManager />
            <TagManager />
            <CommentManager />
            <ReactionAnalytics />
          </div>

          {/* ===== প্ল্যাটফর্ম ও মুড ম্যানেজমেন্ট (প্রায়ই এডিট করতে হয়) ===== */}
          <div className="mb-8">
            <PlatformMoodManager />
          </div>

          {/* ===== ফলব্যাক বায়ো ম্যানেজমেন্ট (প্রায়ই কাস্টমাইজ করতে হয়) ===== */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-8">
            <FallbackBioManager />
            <FallbackAnalytics />
          </div>

          {/* ===== ইউজার স্ট্যাটাস ম্যানেজমেন্ট ===== */}
          <div className="mb-8">
            <UserStatusManager />
          </div>

          {/* ===== ফলব্যাক ইমেজ টেমপ্লেট ===== */}
          <div className="mb-8">
            <FallbackImageManager />
          </div>

          {/* ===== AI সেটিংস ===== */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-8">
            <AIProviderSettings />
            <ImageGenerationSettings />
          </div>

          {/* ===== ফন্ট ম্যানেজার ===== */}
          <div className="mb-8">
            <FontManager />
          </div>

          {/* ===== নোটিফিকেশন ও নিউজলেটার ===== */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-8">
            <PushNotificationManager />
            <div className="bg-card rounded-xl border border-border p-4 sm:p-6">
              <h3 className="text-lg font-bold text-foreground font-bengali mb-4 flex items-center gap-2">
                📧 নিউজলেটার সাবস্ক্রাইবার
              </h3>
              <NewsletterManager />
            </div>
          </div>

          {/* ===== কম গুরুত্বপূর্ণ: সাধারণ সেটিংস ===== */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-8">
            <GeneralSettings />
            <FooterSettings />
          </div>

          {/* ===== স্ট্যাট অফসেট ম্যানেজমেন্ট ===== */}
          <div className="mb-8">
            <StatOffsetManager />
          </div>

          {/* ===== ইউজার ম্যানেজমেন্ট ===== */}
          <div className="mb-8">
            <UserManagement />
          </div>

          {/* ===== সবচেয়ে কম গুরুত্বপূর্ণ: ডাটা ব্যাকআপ (নিচে) ===== */}
          <div className="mb-8">
            <DataBackupRestore />
          </div>

        </main>
      </div>

      {/* Post Editor Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-5xl max-h-[95vh] overflow-y-auto p-0">
          <DialogHeader className="p-6 pb-0">
            <DialogTitle className="font-bengali text-xl">
              {editingPost ? "পোস্ট এডিট করুন" : "নতুন পোস্ট তৈরি করুন"}
            </DialogTitle>
          </DialogHeader>

          <div className="p-6 pt-4 space-y-6">
            {/* Title */}
            <div>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="পোস্টের শিরোনাম লিখুন..."
                className="text-2xl font-semibold border-0 border-b rounded-none px-0 focus-visible:ring-0 bg-transparent"
              />
            </div>

            {/* Editor */}
            <AdvancedEditor
              content={content}
              onChange={setContent}
              placeholder="পোস্টের বিস্তারিত লিখুন..."
              lastSaved={lastSaved}
            />

            {/* Post Settings Accordion */}
            <Accordion type="multiple" className="w-full" defaultValue={["featured-image", "seo"]}>
              {/* Featured Image */}
              <AccordionItem value="featured-image" className="border rounded-lg px-4 mb-4">
                <AccordionTrigger className="hover:no-underline">
                  <div className="flex items-center gap-2">
                    <Image className="w-4 h-4" />
                    ফিচার্ড ইমেজ
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="pt-2">
                    {featuredImage ? (
                      <div className="relative group">
                        <img
                          src={featuredImage}
                          alt="Featured"
                          className="w-full h-48 object-cover rounded-lg"
                        />
                        <button
                          onClick={() => setFeaturedImage(null)}
                          className="absolute top-2 right-2 bg-destructive text-destructive-foreground p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-border rounded-lg cursor-pointer hover:bg-secondary/20 transition-colors">
                        <div className="flex flex-col items-center justify-center pt-5 pb-6">
                          {uploading ? (
                            <p className="text-muted-foreground">আপলোড হচ্ছে...</p>
                          ) : (
                            <>
                              <Image className="w-8 h-8 text-muted-foreground mb-2" />
                              <p className="text-sm text-muted-foreground">ছবি আপলোড করুন</p>
                            </>
                          )}
                        </div>
                        <input
                          type="file"
                          className="hidden"
                          accept="image/*"
                          onChange={handleImageUpload}
                          disabled={uploading}
                        />
                      </label>
                    )}
                  </div>
                </AccordionContent>
              </AccordionItem>

              {/* Excerpt & Permalink */}
              <AccordionItem value="excerpt" className="border rounded-lg px-4 mb-4">
                <AccordionTrigger className="hover:no-underline">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    সংক্ষিপ্ত বিবরণ ও পার্মালিংক
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-4 pt-2">
                    <div>
                      <Label htmlFor="excerpt">সংক্ষিপ্ত বিবরণ</Label>
                      <Textarea
                        id="excerpt"
                        value={excerpt}
                        onChange={(e) => setExcerpt(e.target.value)}
                        placeholder="পোস্টের সংক্ষিপ্ত বিবরণ..."
                        className="mt-2 min-h-[80px]"
                      />
                    </div>
                    <div>
                      <Label htmlFor="customSlug">কাস্টম পার্মালিংক</Label>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-sm text-muted-foreground">/blog/</span>
                        <Input
                          id="customSlug"
                          value={customSlug}
                          onChange={(e) => setCustomSlug(e.target.value)}
                          placeholder={generateSlug(title) || "custom-url-slug"}
                          className="flex-1"
                        />
                      </div>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>

              {/* SEO */}
              <AccordionItem value="seo" className="border rounded-lg px-4 mb-4">
                <AccordionTrigger className="hover:no-underline">
                  <div className="flex items-center gap-2">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      seoScore >= 80 ? "bg-green-500/20 text-green-600" : 
                      seoScore >= 50 ? "bg-yellow-500/20 text-yellow-600" : 
                      "bg-red-500/20 text-red-600"
                    }`}>
                      {seoScore}
                    </div>
                    SEO সেটিংস
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="pt-2">
                    <SEOAnalyzer
                      title={title}
                      content={content}
                      excerpt={excerpt}
                      featuredImage={featuredImage}
                      metaTitle={metaTitle}
                      metaDescription={metaDescription}
                      focusKeyword={focusKeyword}
                      onMetaTitleChange={setMetaTitle}
                      onMetaDescriptionChange={setMetaDescription}
                      onFocusKeywordChange={setFocusKeyword}
                      onScoreChange={handleSeoScoreChange}
                    />
                  </div>
                </AccordionContent>
              </AccordionItem>

              {/* Category & Tags */}
              <AccordionItem value="taxonomy" className="border rounded-lg px-4 mb-4">
                <AccordionTrigger className="hover:no-underline">
                  <div className="flex items-center gap-2">
                    ক্যাটাগরি ও ট্যাগ
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-4 pt-2">
                    <div>
                      <Label>ক্যাটাগরি</Label>
                      <Select value={categoryId} onValueChange={setCategoryId}>
                        <SelectTrigger className="mt-2">
                          <SelectValue placeholder="ক্যাটাগরি নির্বাচন করুন" />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((cat) => (
                            <SelectItem key={cat.id} value={cat.id}>
                              {cat.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>ট্যাগ</Label>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {tags.map((tag) => (
                          <Badge
                            key={tag.id}
                            variant={selectedTags.includes(tag.id) ? "default" : "outline"}
                            className="cursor-pointer"
                            onClick={() => toggleTag(tag.id)}
                          >
                            {tag.name}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>

              {/* TOC & Status */}
              <AccordionItem value="settings" className="border rounded-lg px-4 mb-4">
                <AccordionTrigger className="hover:no-underline">
                  পোস্ট সেটিংস
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-4 pt-2">
                    {/* TOC Toggle */}
                    <div className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg">
                      <div>
                        <Label className="text-sm font-medium">টেবিল অফ কনটেন্ট (TOC)</Label>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          পোস্টে সূচিপত্র দেখান
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowToc(!showToc)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                          showToc ? 'bg-primary' : 'bg-muted'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            showToc ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Status */}
                    <div>
                      <Label>স্ট্যাটাস</Label>
                      <Select value={status} onValueChange={(v) => setStatus(v as "draft" | "published")}>
                        <SelectTrigger className="mt-2">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="draft">ড্রাফট</SelectItem>
                          <SelectItem value="published">পাবলিশ</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Push Notification Toggle - Only for new posts */}
                    {!editingPost && status === "published" && (
                      <div className="flex items-center justify-between p-3 bg-primary/10 rounded-lg border border-primary/20">
                        <div>
                          <Label className="text-sm font-medium">পুশ নোটিফিকেশন পাঠান</Label>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            পাবলিশ হলে সব সাবস্ক্রাইবারকে নোটিফিকেশন পাঠাবে
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSendPushOnPublish(!sendPushOnPublish)}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                            sendPushOnPublish ? 'bg-primary' : 'bg-muted'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                              sendPushOnPublish ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>
                    )}
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-4 border-t border-border sticky bottom-0 bg-background py-4">
              <Button variant="outline" onClick={handleCloseDialog}>
                <X className="w-4 h-4" />
                বাতিল
              </Button>
              <Button variant="hero" onClick={handleSave} disabled={saving}>
                <Save className="w-4 h-4" />
                {saving ? "সেভ হচ্ছে..." : "সেভ করুন"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default Admin;

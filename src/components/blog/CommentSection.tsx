import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { MessageCircle, Send, User, Calendar, Sparkles, Reply, ChevronDown, ChevronUp } from "lucide-react";

interface Comment {
  id: string;
  author_name: string;
  content: string;
  created_at: string;
  parent_id: string | null;
  replies?: Comment[];
}

interface CommentSectionProps {
  postId: string;
}

const CommentSection = ({ postId }: CommentSectionProps) => {
  const { toast } = useToast();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [expandedReplies, setExpandedReplies] = useState<Set<string>>(new Set());

  // Form state
  const [authorName, setAuthorName] = useState("");
  const [authorEmail, setAuthorEmail] = useState("");
  const [content, setContent] = useState("");

  // Reply form state
  const [replyAuthorName, setReplyAuthorName] = useState("");
  const [replyContent, setReplyContent] = useState("");

  useEffect(() => {
    fetchComments();
  }, [postId]);

  const fetchComments = async () => {
    try {
      const { data, error } = await supabase
        .from("comments")
        .select("id, author_name, content, created_at, parent_id")
        .eq("post_id", postId)
        .eq("status", "approved")
        .order("created_at", { ascending: false });

      if (error) throw error;
      
      // Organize comments into parent-child structure
      const parentComments: Comment[] = [];
      const repliesMap: Map<string, Comment[]> = new Map();
      
      (data || []).forEach((comment) => {
        if (comment.parent_id) {
          const existingReplies = repliesMap.get(comment.parent_id) || [];
          repliesMap.set(comment.parent_id, [...existingReplies, comment]);
        } else {
          parentComments.push(comment);
        }
      });
      
      // Attach replies to parent comments
      parentComments.forEach((comment) => {
        comment.replies = repliesMap.get(comment.id) || [];
      });
      
      setComments(parentComments);
    } catch (error) {
      console.error("Error fetching comments:", error);
    } finally {
      setLoading(false);
    }
  };

  const MAX_NAME_LENGTH = 100;
  const MAX_CONTENT_LENGTH = 5000;
  const MAX_EMAIL_LENGTH = 255;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedName = authorName.trim();
    const trimmedContent = content.trim();
    const trimmedEmail = authorEmail.trim();

    if (!trimmedName || !trimmedContent) {
      toast({
        title: "সমস্যা হয়েছে",
        description: "নাম ও মন্তব্য লিখুন",
        variant: "destructive",
      });
      return;
    }

    // Input validation - length limits
    if (trimmedName.length > MAX_NAME_LENGTH) {
      toast({
        title: "নাম খুব বড়",
        description: `নাম ${MAX_NAME_LENGTH} অক্ষরের মধ্যে হতে হবে`,
        variant: "destructive",
      });
      return;
    }

    if (trimmedContent.length > MAX_CONTENT_LENGTH) {
      toast({
        title: "মন্তব্য খুব বড়",
        description: `মন্তব্য ${MAX_CONTENT_LENGTH} অক্ষরের মধ্যে হতে হবে`,
        variant: "destructive",
      });
      return;
    }

    if (trimmedEmail && trimmedEmail.length > MAX_EMAIL_LENGTH) {
      toast({
        title: "ইমেইল খুব বড়",
        description: `ইমেইল ${MAX_EMAIL_LENGTH} অক্ষরের মধ্যে হতে হবে`,
        variant: "destructive",
      });
      return;
    }

    // Basic email format validation
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      toast({
        title: "সমস্যা হয়েছে",
        description: "সঠিক ইমেইল দিন",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);

    try {
      const { error } = await supabase.from("comments").insert([
        {
          post_id: postId,
          author_name: trimmedName.substring(0, MAX_NAME_LENGTH),
          author_email: trimmedEmail ? trimmedEmail.substring(0, MAX_EMAIL_LENGTH) : null,
          content: trimmedContent.substring(0, MAX_CONTENT_LENGTH),
          status: "pending",
          parent_id: null,
        },
      ]);

      if (error) throw error;

      toast({
        title: "মন্তব্য পাঠানো হয়েছে",
        description: "আপনার মন্তব্য অনুমোদনের পর দেখা যাবে",
      });

      setAuthorName("");
      setAuthorEmail("");
      setContent("");
    } catch (error) {
      console.error("Error submitting comment:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "মন্তব্য পাঠাতে সমস্যা হয়েছে",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReplySubmit = async (e: React.FormEvent, parentId: string) => {
    e.preventDefault();

    const trimmedName = replyAuthorName.trim();
    const trimmedContent = replyContent.trim();

    if (!trimmedName || !trimmedContent) {
      toast({
        title: "সমস্যা হয়েছে",
        description: "নাম ও উত্তর লিখুন",
        variant: "destructive",
      });
      return;
    }

    // Input validation - length limits
    if (trimmedName.length > MAX_NAME_LENGTH) {
      toast({
        title: "নাম খুব বড়",
        description: `নাম ${MAX_NAME_LENGTH} অক্ষরের মধ্যে হতে হবে`,
        variant: "destructive",
      });
      return;
    }

    if (trimmedContent.length > MAX_CONTENT_LENGTH) {
      toast({
        title: "উত্তর খুব বড়",
        description: `উত্তর ${MAX_CONTENT_LENGTH} অক্ষরের মধ্যে হতে হবে`,
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);

    try {
      const { error } = await supabase.from("comments").insert([
        {
          post_id: postId,
          author_name: trimmedName.substring(0, MAX_NAME_LENGTH),
          content: trimmedContent.substring(0, MAX_CONTENT_LENGTH),
          status: "pending",
          parent_id: parentId,
        },
      ]);

      if (error) throw error;

      toast({
        title: "উত্তর পাঠানো হয়েছে",
        description: "আপনার উত্তর অনুমোদনের পর দেখা যাবে",
      });

      setReplyAuthorName("");
      setReplyContent("");
      setReplyingTo(null);
    } catch (error) {
      console.error("Error submitting reply:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "উত্তর পাঠাতে সমস্যা হয়েছে",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const toggleReplies = (commentId: string) => {
    setExpandedReplies((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(commentId)) {
        newSet.delete(commentId);
      } else {
        newSet.add(commentId);
      }
      return newSet;
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("bn-BD", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const totalComments = comments.reduce((acc, comment) => acc + 1 + (comment.replies?.length || 0), 0);

  return (
    <section className="mt-16 pt-10 border-t border-border/50">
      {/* Beautiful Section Header */}
      <div className="text-center mb-10">
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="h-[2px] w-10 bg-gradient-to-r from-transparent to-primary/60"></div>
          <Sparkles className="w-5 h-5 text-primary animate-pulse" />
          <div className="h-[2px] w-10 bg-gradient-to-l from-transparent to-primary/60"></div>
        </div>
        <h2 className="text-3xl md:text-4xl font-bold mb-3">
          <span className="bg-gradient-to-r from-primary via-accent to-primary bg-[length:200%_auto] animate-gradient bg-clip-text text-transparent">
            মন্তব্য
          </span>
          <span className="ml-3 text-2xl text-muted-foreground font-normal">({totalComments})</span>
        </h2>
        <p className="text-muted-foreground">আপনার মতামত জানান</p>
      </div>

      {/* Comment Form */}
      <div className="bg-card rounded-xl border border-border p-6 mb-8">
        <h3 className="text-lg font-semibold text-foreground mb-4 font-bengali">
          আপনার মন্তব্য লিখুন
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="author-name">নাম *</Label>
              <Input
                id="author-name"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="আপনার নাম"
                className="mt-1"
                required
              />
            </div>
            <div>
              <Label htmlFor="author-email">ইমেইল (ঐচ্ছিক)</Label>
              <Input
                id="author-email"
                type="email"
                value={authorEmail}
                onChange={(e) => setAuthorEmail(e.target.value)}
                placeholder="আপনার ইমেইল"
                className="mt-1"
              />
            </div>
          </div>
          <div>
            <Label htmlFor="comment-content">মন্তব্য *</Label>
            <Textarea
              id="comment-content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="আপনার মন্তব্য লিখুন..."
              className="mt-1 min-h-[100px]"
              required
            />
          </div>
          <Button type="submit" variant="hero" disabled={submitting}>
            <Send className="w-4 h-4" />
            {submitting ? "পাঠানো হচ্ছে..." : "মন্তব্য পাঠান"}
          </Button>
        </form>
      </div>

      {/* Comments List */}
      {loading ? (
        <p className="text-muted-foreground text-center py-8">লোড হচ্ছে...</p>
      ) : comments.length === 0 ? (
        <div className="text-center py-8 bg-secondary/30 rounded-xl">
          <MessageCircle className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">এখনও কোন মন্তব্য নেই</p>
          <p className="text-sm text-muted-foreground mt-1">
            প্রথম মন্তব্যকারী হোন!
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {comments.map((comment) => (
            <div key={comment.id} className="space-y-3">
              {/* Parent Comment */}
              <div className="bg-secondary/30 rounded-xl p-5">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <User className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="font-medium text-foreground">
                        {comment.author_name}
                      </span>
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Calendar className="w-3 h-3" />
                        {formatDate(comment.created_at)}
                      </span>
                    </div>
                    <p className="text-foreground/90 leading-relaxed mb-3">
                      {comment.content}
                    </p>
                    
                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}
                        className="flex items-center gap-1.5 text-sm text-primary hover:text-primary/80 transition-colors"
                      >
                        <Reply className="w-4 h-4" />
                        উত্তর দিন
                      </button>
                      
                      {comment.replies && comment.replies.length > 0 && (
                        <button
                          onClick={() => toggleReplies(comment.id)}
                          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
                        >
                          {expandedReplies.has(comment.id) ? (
                            <>
                              <ChevronUp className="w-4 h-4" />
                              উত্তর লুকান ({comment.replies.length})
                            </>
                          ) : (
                            <>
                              <ChevronDown className="w-4 h-4" />
                              উত্তর দেখুন ({comment.replies.length})
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                
                {/* Reply Form */}
                {replyingTo === comment.id && (
                  <div className="mt-4 ml-12 p-4 bg-background/50 rounded-lg border border-border/50">
                    <h4 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
                      <Reply className="w-4 h-4 text-primary" />
                      {comment.author_name} কে উত্তর দিন
                    </h4>
                    <form onSubmit={(e) => handleReplySubmit(e, comment.id)} className="space-y-3">
                      <div>
                        <Input
                          value={replyAuthorName}
                          onChange={(e) => setReplyAuthorName(e.target.value)}
                          placeholder="আপনার নাম"
                          required
                        />
                      </div>
                      <div>
                        <Textarea
                          value={replyContent}
                          onChange={(e) => setReplyContent(e.target.value)}
                          placeholder="আপনার উত্তর লিখুন..."
                          className="min-h-[80px]"
                          required
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button type="submit" size="sm" variant="hero" disabled={submitting}>
                          <Send className="w-3 h-3" />
                          উত্তর পাঠান
                        </Button>
                        <Button 
                          type="button" 
                          size="sm" 
                          variant="outline" 
                          onClick={() => setReplyingTo(null)}
                        >
                          বাতিল
                        </Button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
              
              {/* Replies */}
              {comment.replies && comment.replies.length > 0 && expandedReplies.has(comment.id) && (
                <div className="ml-8 space-y-3">
                  {comment.replies.map((reply) => (
                    <div key={reply.id} className="bg-primary/5 rounded-xl p-4 border-l-4 border-primary/30">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <User className="w-4 h-4 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className="font-medium text-foreground text-sm">
                              {reply.author_name}
                            </span>
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Calendar className="w-3 h-3" />
                              {formatDate(reply.created_at)}
                            </span>
                          </div>
                          <p className="text-foreground/90 text-sm leading-relaxed">
                            {reply.content}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default CommentSection;
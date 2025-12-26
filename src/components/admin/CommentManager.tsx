import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { MessageCircle, Check, X, Trash2, Clock, CheckCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface Comment {
  id: string;
  post_id: string;
  author_name: string;
  author_email: string | null;
  content: string;
  status: string;
  created_at: string;
  post_title?: string;
}

const CommentManager = () => {
  const { toast } = useToast();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchComments();
  }, []);

  const fetchComments = async () => {
    try {
      const { data: commentsData, error: commentsError } = await supabase
        .from("comments")
        .select("*")
        .order("created_at", { ascending: false });

      if (commentsError) throw commentsError;

      // Fetch post titles
      if (commentsData && commentsData.length > 0) {
        const postIds = [...new Set(commentsData.map(c => c.post_id))];
        const { data: postsData } = await supabase
          .from("posts")
          .select("id, title")
          .in("id", postIds);

        const postMap = new Map(postsData?.map(p => [p.id, p.title]) || []);
        
        const enrichedComments = commentsData.map(comment => ({
          ...comment,
          post_title: postMap.get(comment.post_id) || "Unknown Post",
        }));

        setComments(enrichedComments);
      } else {
        setComments([]);
      }
    } catch (error) {
      console.error("Error fetching comments:", error);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (commentId: string, status: string) => {
    try {
      const { error } = await supabase
        .from("comments")
        .update({ status })
        .eq("id", commentId);

      if (error) throw error;

      toast({
        title: "সফল!",
        description: status === "approved" ? "মন্তব্য অনুমোদিত হয়েছে" : "মন্তব্য প্রত্যাখ্যান হয়েছে",
      });

      fetchComments();
    } catch (error) {
      console.error("Error updating comment:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "মন্তব্য আপডেট করতে সমস্যা হয়েছে",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!confirm("আপনি কি এই মন্তব্য ডিলিট করতে চান?")) return;

    try {
      const { error } = await supabase
        .from("comments")
        .delete()
        .eq("id", commentId);

      if (error) throw error;

      toast({
        title: "সফল!",
        description: "মন্তব্য ডিলিট হয়েছে",
      });

      fetchComments();
    } catch (error) {
      console.error("Error deleting comment:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "মন্তব্য ডিলিট করতে সমস্যা হয়েছে",
        variant: "destructive",
      });
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("bn-BD", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const pendingCount = comments.filter(c => c.status === "pending").length;

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <MessageCircle className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-semibold text-foreground font-bengali">
            মন্তব্য ম্যানেজমেন্ট
          </h3>
          {pendingCount > 0 && (
            <Badge variant="destructive">{pendingCount} অপেক্ষায়</Badge>
          )}
        </div>
      </div>

      {loading ? (
        <p className="text-muted-foreground text-center py-4">লোড হচ্ছে...</p>
      ) : comments.length === 0 ? (
        <p className="text-muted-foreground text-center py-4">কোন মন্তব্য নেই</p>
      ) : (
        <div className="space-y-3 max-h-[400px] overflow-y-auto">
          {comments.map((comment) => (
            <div
              key={comment.id}
              className={`p-4 rounded-lg border ${
                comment.status === "pending"
                  ? "border-yellow-500/50 bg-yellow-500/5"
                  : comment.status === "approved"
                  ? "border-green-500/30 bg-green-500/5"
                  : "border-red-500/30 bg-red-500/5"
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="font-medium text-foreground text-sm">
                      {comment.author_name}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(comment.created_at)}
                    </span>
                    <Badge
                      variant={
                        comment.status === "pending"
                          ? "outline"
                          : comment.status === "approved"
                          ? "default"
                          : "destructive"
                      }
                      className="text-xs"
                    >
                      {comment.status === "pending" && <Clock className="w-3 h-3 mr-1" />}
                      {comment.status === "approved" && <CheckCircle className="w-3 h-3 mr-1" />}
                      {comment.status === "pending"
                        ? "অপেক্ষায়"
                        : comment.status === "approved"
                        ? "অনুমোদিত"
                        : "প্রত্যাখ্যাত"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mb-2 truncate">
                    পোস্ট: {comment.post_title}
                  </p>
                  <p className="text-sm text-foreground/90 line-clamp-2">
                    {comment.content}
                  </p>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  {comment.status === "pending" && (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-green-600 hover:text-green-600 hover:bg-green-500/10"
                        onClick={() => updateStatus(comment.id, "approved")}
                      >
                        <Check className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-600 hover:bg-red-500/10"
                        onClick={() => updateStatus(comment.id, "rejected")}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => handleDelete(comment.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CommentManager;

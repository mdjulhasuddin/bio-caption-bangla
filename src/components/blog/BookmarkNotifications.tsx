import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getBookmarks } from "@/components/blog/BookmarkButton";
import { useToast } from "@/hooks/use-toast";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

interface BookmarkedPost {
  id: string;
  title: string;
  slug: string;
  image?: string | null;
  savedAt: string;
}

interface UpdatedPost {
  id: string;
  title: string;
  slug: string;
  updated_at: string;
}

const LAST_CHECK_KEY = "bio_caption_last_bookmark_check";

export const useBookmarkNotifications = () => {
  const [updatedPosts, setUpdatedPosts] = useState<UpdatedPost[]>([]);
  const [hasNewUpdates, setHasNewUpdates] = useState(false);
  const { toast } = useToast();

  const checkForUpdates = async () => {
    const bookmarks = getBookmarks();
    if (bookmarks.length === 0) return;

    const lastCheck = localStorage.getItem(LAST_CHECK_KEY);
    const lastCheckDate = lastCheck ? new Date(lastCheck) : new Date(0);

    try {
      const bookmarkIds = bookmarks.map(b => b.id);
      
      const { data: posts, error } = await supabase
        .from("posts")
        .select("id, title, slug, updated_at")
        .in("id", bookmarkIds)
        .eq("status", "published");

      if (error) throw error;

      // Find posts updated after last check and after bookmark was saved
      const updated = posts?.filter(post => {
        const bookmark = bookmarks.find(b => b.id === post.id);
        if (!bookmark) return false;
        
        const postUpdated = new Date(post.updated_at);
        const bookmarkSaved = new Date(bookmark.savedAt);
        
        return postUpdated > lastCheckDate && postUpdated > bookmarkSaved;
      }) || [];

      if (updated.length > 0) {
        setUpdatedPosts(updated);
        setHasNewUpdates(true);
      }

      // Update last check time
      localStorage.setItem(LAST_CHECK_KEY, new Date().toISOString());
    } catch (error) {
      console.error("Error checking bookmark updates:", error);
    }
  };

  const showNotification = () => {
    if (updatedPosts.length === 0) return;

    toast({
      title: `${updatedPosts.length}টি সংরক্ষিত পোস্ট আপডেট হয়েছে`,
      description: updatedPosts[0].title + (updatedPosts.length > 1 ? ` এবং আরও ${updatedPosts.length - 1}টি` : ""),
      action: (
        <Link to={`/blog/${updatedPosts[0].slug}`}>
          <Button size="sm" variant="outline">দেখুন</Button>
        </Link>
      ),
    });
  };

  const clearNotifications = () => {
    setUpdatedPosts([]);
    setHasNewUpdates(false);
  };

  useEffect(() => {
    checkForUpdates();
  }, []);

  useEffect(() => {
    if (hasNewUpdates && updatedPosts.length > 0) {
      showNotification();
    }
  }, [hasNewUpdates, updatedPosts]);

  return {
    updatedPosts,
    hasNewUpdates,
    checkForUpdates,
    clearNotifications,
  };
};

const BookmarkNotificationBell = () => {
  const { hasNewUpdates, updatedPosts, clearNotifications } = useBookmarkNotifications();

  if (!hasNewUpdates || updatedPosts.length === 0) return null;

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        className="relative"
        onClick={clearNotifications}
      >
        <Bell className="w-5 h-5" />
        <span className="absolute -top-1 -right-1 w-5 h-5 bg-accent text-accent-foreground text-xs rounded-full flex items-center justify-center animate-pulse">
          {updatedPosts.length}
        </span>
      </Button>
    </div>
  );
};

export default BookmarkNotificationBell;

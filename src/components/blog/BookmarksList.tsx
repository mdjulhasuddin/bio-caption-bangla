import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Bookmark, Trash2, Clock, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getBookmarks } from "./BookmarkButton";

interface BookmarkedPost {
  id: string;
  title: string;
  slug: string;
  image?: string | null;
  savedAt: string;
}

const BOOKMARKS_KEY = "bio_caption_bookmarks";

const BookmarksList = () => {
  const [bookmarks, setBookmarks] = useState<BookmarkedPost[]>([]);

  useEffect(() => {
    setBookmarks(getBookmarks());
  }, []);

  const removeBookmark = (postId: string) => {
    const filtered = bookmarks.filter(b => b.id !== postId);
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(filtered));
    setBookmarks(filtered);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("bn-BD", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  if (bookmarks.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 rounded-full bg-muted mx-auto mb-4 flex items-center justify-center">
          <Bookmark className="w-8 h-8 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-medium text-foreground mb-2">কোন সংরক্ষিত পোস্ট নেই</h3>
        <p className="text-muted-foreground">
          পড়ার জন্য পোস্ট সংরক্ষণ করুন এবং পরে সহজে খুঁজে পান
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-primary-foreground" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-foreground">সংরক্ষিত পোস্ট</h3>
          <p className="text-sm text-muted-foreground">{bookmarks.length}টি পোস্ট সংরক্ষিত</p>
        </div>
      </div>

      {/* Bookmarks List */}
      <div className="space-y-3">
        {bookmarks.map((post) => (
          <div
            key={post.id}
            className="group flex items-center gap-4 p-4 rounded-xl bg-card border border-border hover:border-primary/30 hover:shadow-soft transition-all duration-300"
          >
            {post.image && (
              <Link to={`/blog/${post.slug}`} className="shrink-0">
                <img
                  src={post.image}
                  alt=""
                  className="w-16 h-16 rounded-lg object-cover"
                />
              </Link>
            )}
            <div className="flex-1 min-w-0">
              <Link
                to={`/blog/${post.slug}`}
                className="font-medium text-foreground hover:text-primary transition-colors line-clamp-2"
              >
                {post.title}
              </Link>
              <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                <Clock className="w-3 h-3" />
                সংরক্ষিত: {formatDate(post.savedAt)}
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => removeBookmark(post.id)}
              className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default BookmarksList;

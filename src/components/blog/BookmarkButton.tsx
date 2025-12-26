import { useState, useEffect } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface BookmarkButtonProps {
  postId: string;
  postTitle: string;
  postSlug: string;
  postImage?: string | null;
}

interface BookmarkedPost {
  id: string;
  title: string;
  slug: string;
  image?: string | null;
  savedAt: string;
}

const BOOKMARKS_KEY = "bio_caption_bookmarks";

export const getBookmarks = (): BookmarkedPost[] => {
  try {
    const stored = localStorage.getItem(BOOKMARKS_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
};

const BookmarkButton = ({ postId, postTitle, postSlug, postImage }: BookmarkButtonProps) => {
  const [isBookmarked, setIsBookmarked] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const bookmarks = getBookmarks();
    setIsBookmarked(bookmarks.some(b => b.id === postId));
  }, [postId]);

  const toggleBookmark = () => {
    const bookmarks = getBookmarks();
    
    if (isBookmarked) {
      // Remove bookmark
      const filtered = bookmarks.filter(b => b.id !== postId);
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(filtered));
      setIsBookmarked(false);
      toast({
        title: "বুকমার্ক সরানো হয়েছে",
        description: "পোস্টটি আপনার সংরক্ষিত তালিকা থেকে সরানো হয়েছে",
      });
    } else {
      // Add bookmark
      const newBookmark: BookmarkedPost = {
        id: postId,
        title: postTitle,
        slug: postSlug,
        image: postImage,
        savedAt: new Date().toISOString(),
      };
      bookmarks.unshift(newBookmark);
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks));
      setIsBookmarked(true);
      toast({
        title: "বুকমার্ক করা হয়েছে",
        description: "পোস্টটি আপনার সংরক্ষিত তালিকায় যোগ হয়েছে",
      });
    }
  };

  return (
    <Button
      variant={isBookmarked ? "default" : "outline"}
      size="sm"
      onClick={toggleBookmark}
      className={`gap-2 transition-all duration-300 ${
        isBookmarked 
          ? "bg-primary text-primary-foreground shadow-glow" 
          : "border-primary/50 text-foreground hover:bg-primary hover:text-primary-foreground hover:border-primary"
      }`}
    >
      {isBookmarked ? (
        <>
          <BookmarkCheck className="w-4 h-4" />
          সংরক্ষিত
        </>
      ) : (
        <>
          <Bookmark className="w-4 h-4" />
          সংরক্ষণ করুন
        </>
      )}
    </Button>
  );
};

export default BookmarkButton;

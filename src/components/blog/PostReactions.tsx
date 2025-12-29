import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Heart, ThumbsUp, Star, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface PostReactionsProps {
  postId: string;
}

interface ReactionCounts {
  like: number;
  love: number;
  star: number;
}

const PostReactions = ({ postId }: PostReactionsProps) => {
  const { toast } = useToast();
  const [counts, setCounts] = useState<ReactionCounts>({ like: 0, love: 0, star: 0 });
  const [userReactions, setUserReactions] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [animating, setAnimating] = useState<string | null>(null);

  // Generate a unique identifier for the user (session-based)
  const getUserIdentifier = () => {
    let identifier = localStorage.getItem("user_reaction_id");
    if (!identifier) {
      identifier = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      localStorage.setItem("user_reaction_id", identifier);
    }
    return identifier;
  };

  useEffect(() => {
    fetchReactions();
  }, [postId]);

  const fetchReactions = async () => {
    try {
      const userIdentifier = getUserIdentifier();
      
      // Fetch all reactions for this post
      const { data, error } = await supabase
        .from("post_reactions")
        .select("reaction_type, user_identifier")
        .eq("post_id", postId);

      if (error) throw error;

      // Count reactions
      const newCounts: ReactionCounts = { like: 0, love: 0, star: 0 };
      const userReacts = new Set<string>();

      (data || []).forEach((reaction) => {
        const type = reaction.reaction_type as keyof ReactionCounts;
        if (type in newCounts) {
          newCounts[type]++;
        }
        if (reaction.user_identifier === userIdentifier) {
          userReacts.add(reaction.reaction_type);
        }
      });

      setCounts(newCounts);
      setUserReactions(userReacts);
    } catch (error) {
      console.error("Error fetching reactions:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleReaction = async (reactionType: string) => {
    const userIdentifier = getUserIdentifier();
    const hasReacted = userReactions.has(reactionType);

    // Trigger animation
    setAnimating(reactionType);
    setTimeout(() => setAnimating(null), 300);

    try {
      if (hasReacted) {
        // Remove reaction
        const { error } = await supabase
          .from("post_reactions")
          .delete()
          .eq("post_id", postId)
          .eq("user_identifier", userIdentifier)
          .eq("reaction_type", reactionType);

        if (error) throw error;

        setCounts((prev) => ({
          ...prev,
          [reactionType]: Math.max(0, prev[reactionType as keyof ReactionCounts] - 1),
        }));
        setUserReactions((prev) => {
          const newSet = new Set(prev);
          newSet.delete(reactionType);
          return newSet;
        });
      } else {
        // Add reaction
        const { error } = await supabase.from("post_reactions").insert([
          {
            post_id: postId,
            user_identifier: userIdentifier,
            reaction_type: reactionType,
          },
        ]);

        if (error) {
          if (error.code === "23505") {
            // Duplicate - already reacted
            return;
          }
          throw error;
        }

        setCounts((prev) => ({
          ...prev,
          [reactionType]: prev[reactionType as keyof ReactionCounts] + 1,
        }));
        setUserReactions((prev) => new Set(prev).add(reactionType));

        toast({
          title: "ধন্যবাদ!",
          description: "আপনার রিয়াকশন সংরক্ষণ করা হয়েছে",
        });
      }
    } catch (error) {
      console.error("Error handling reaction:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "রিয়াকশন দিতে সমস্যা হয়েছে",
        variant: "destructive",
      });
    }
  };

  const reactions = [
    { 
      type: "like", 
      icon: ThumbsUp, 
      label: "ভালো লাগলো",
      activeColor: "text-blue-500",
      activeBg: "bg-blue-500/10 border-blue-500/30"
    },
    { 
      type: "love", 
      icon: Heart, 
      label: "ভালোবাসি",
      activeColor: "text-red-500",
      activeBg: "bg-red-500/10 border-red-500/30"
    },
    { 
      type: "star", 
      icon: Star, 
      label: "অসাধারণ",
      activeColor: "text-yellow-500",
      activeBg: "bg-yellow-500/10 border-yellow-500/30"
    },
  ];

  if (loading) {
    return null;
  }

  const totalReactions = counts.like + counts.love + counts.star;

  return (
    <div className="my-8 sm:my-10 lg:my-12 px-2 sm:px-0">
      {/* Section Header */}
      <div className="text-center mb-5 sm:mb-6 lg:mb-8">
        <div className="flex items-center justify-center gap-2 sm:gap-3 mb-2 sm:mb-3">
          <div className="h-[2px] w-6 sm:w-8 bg-gradient-to-r from-transparent to-primary/60"></div>
          <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-primary animate-pulse" />
          <div className="h-[2px] w-6 sm:w-8 bg-gradient-to-l from-transparent to-primary/60"></div>
        </div>
        <h3 className="text-lg sm:text-xl lg:text-2xl font-bold">
          <span className="bg-gradient-to-r from-primary via-accent to-primary bg-[length:200%_auto] animate-gradient bg-clip-text text-transparent">
            পোস্টটি কেমন লাগলো?
          </span>
        </h3>
        {totalReactions > 0 && (
          <p className="text-xs sm:text-sm text-muted-foreground mt-1 sm:mt-2">
            মোট {totalReactions} জন রিয়াক্ট করেছেন
          </p>
        )}
      </div>

      {/* Reaction Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
        {reactions.map((reaction) => {
          const Icon = reaction.icon;
          const isActive = userReactions.has(reaction.type);
          const count = counts[reaction.type as keyof ReactionCounts];
          const isAnimating = animating === reaction.type;

          return (
            <button
              key={reaction.type}
              onClick={() => handleReaction(reaction.type)}
              className={cn(
                "group flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 lg:px-5 py-2 sm:py-2.5 rounded-full border-2 transition-all duration-200 text-sm sm:text-base",
                isActive
                  ? `${reaction.activeBg} ${reaction.activeColor}`
                  : "border-border/50 bg-secondary/30 text-muted-foreground hover:border-primary/30 hover:bg-primary/5",
                isAnimating && "scale-110"
              )}
            >
              <Icon 
                className={cn(
                  "w-4 h-4 sm:w-5 sm:h-5 transition-all duration-200",
                  isActive ? `${reaction.activeColor} fill-current` : "group-hover:text-primary",
                  isAnimating && "animate-bounce"
                )} 
              />
              <span className="font-medium hidden xs:inline sm:inline">{reaction.label}</span>
              {count > 0 && (
                <span className={cn(
                  "min-w-[20px] sm:min-w-[24px] h-5 sm:h-6 px-1 sm:px-1.5 rounded-full text-xs font-bold flex items-center justify-center",
                  isActive ? "bg-background/50" : "bg-muted"
                )}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default PostReactions;
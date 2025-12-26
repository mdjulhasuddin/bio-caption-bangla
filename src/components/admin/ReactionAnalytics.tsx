import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Heart, Star, ThumbsUp, TrendingUp, Sparkles } from "lucide-react";

interface PostReactionData {
  post_id: string;
  post_title: string;
  post_slug: string;
  like_count: number;
  love_count: number;
  star_count: number;
  total_reactions: number;
}

const ReactionAnalytics = () => {
  const [reactionData, setReactionData] = useState<PostReactionData[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalReactions, setTotalReactions] = useState({
    like: 0,
    love: 0,
    star: 0,
    total: 0
  });

  useEffect(() => {
    fetchReactionAnalytics();
  }, []);

  const fetchReactionAnalytics = async () => {
    try {
      // Fetch all reactions
      const { data: reactions, error: reactionsError } = await supabase
        .from("post_reactions")
        .select("post_id, reaction_type");

      if (reactionsError) throw reactionsError;

      // Fetch all posts
      const { data: posts, error: postsError } = await supabase
        .from("posts")
        .select("id, title, slug")
        .eq("status", "published");

      if (postsError) throw postsError;

      // Calculate totals
      let likeTotal = 0;
      let loveTotal = 0;
      let starTotal = 0;

      reactions?.forEach(r => {
        if (r.reaction_type === 'like') likeTotal++;
        else if (r.reaction_type === 'love') loveTotal++;
        else if (r.reaction_type === 'star') starTotal++;
      });

      setTotalReactions({
        like: likeTotal,
        love: loveTotal,
        star: starTotal,
        total: likeTotal + loveTotal + starTotal
      });

      // Group reactions by post
      const postReactions: Record<string, { like: number; love: number; star: number }> = {};
      
      reactions?.forEach(r => {
        if (!postReactions[r.post_id]) {
          postReactions[r.post_id] = { like: 0, love: 0, star: 0 };
        }
        if (r.reaction_type === 'like') postReactions[r.post_id].like++;
        else if (r.reaction_type === 'love') postReactions[r.post_id].love++;
        else if (r.reaction_type === 'star') postReactions[r.post_id].star++;
      });

      // Combine with post data
      const combinedData: PostReactionData[] = posts
        ?.map(post => ({
          post_id: post.id,
          post_title: post.title,
          post_slug: post.slug,
          like_count: postReactions[post.id]?.like || 0,
          love_count: postReactions[post.id]?.love || 0,
          star_count: postReactions[post.id]?.star || 0,
          total_reactions: 
            (postReactions[post.id]?.like || 0) + 
            (postReactions[post.id]?.love || 0) + 
            (postReactions[post.id]?.star || 0)
        }))
        .filter(p => p.total_reactions > 0)
        .sort((a, b) => b.total_reactions - a.total_reactions)
        .slice(0, 10) || [];

      setReactionData(combinedData);
    } catch (error) {
      console.error("Error fetching reaction analytics:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card className="border-border">
        <CardContent className="p-6">
          <p className="text-muted-foreground text-center">লোড হচ্ছে...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border overflow-hidden">
      <CardHeader className="pb-4 bg-gradient-to-r from-primary/5 to-accent/5">
        <CardTitle className="flex items-center gap-2 text-lg">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-primary-foreground" />
          </div>
          <span>রিয়াকশন অ্যানালিটিক্স</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4 space-y-4">
        {/* Total Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-secondary/50 rounded-xl p-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <ThumbsUp className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <p className="text-xl font-bold text-foreground">{totalReactions.like}</p>
              <p className="text-xs text-muted-foreground">ভালো লাগলো</p>
            </div>
          </div>
          <div className="bg-secondary/50 rounded-xl p-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-pink-500/10 flex items-center justify-center">
              <Heart className="w-5 h-5 text-pink-500" />
            </div>
            <div>
              <p className="text-xl font-bold text-foreground">{totalReactions.love}</p>
              <p className="text-xs text-muted-foreground">ভালোবাসি</p>
            </div>
          </div>
          <div className="bg-secondary/50 rounded-xl p-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-yellow-500/10 flex items-center justify-center">
              <Star className="w-5 h-5 text-yellow-500" />
            </div>
            <div>
              <p className="text-xl font-bold text-foreground">{totalReactions.star}</p>
              <p className="text-xs text-muted-foreground">অসাধারণ</p>
            </div>
          </div>
          <div className="bg-gradient-to-br from-primary/10 to-accent/10 rounded-xl p-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-xl font-bold text-foreground">{totalReactions.total}</p>
              <p className="text-xs text-muted-foreground">মোট রিয়াকশন</p>
            </div>
          </div>
        </div>

        {/* Top Posts */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            সবচেয়ে জনপ্রিয় পোস্ট
          </h4>
          
          {reactionData.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              এখনো কোন রিয়াকশন নেই
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {reactionData.map((post, index) => (
                <div 
                  key={post.post_id} 
                  className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors"
                >
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                    index === 0 
                      ? "bg-yellow-500 text-yellow-900" 
                      : index === 1 
                      ? "bg-gray-300 text-gray-700" 
                      : index === 2 
                      ? "bg-amber-600 text-amber-100"
                      : "bg-secondary text-muted-foreground"
                  }`}>
                    {index + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {post.post_title}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="secondary" className="text-xs gap-1 bg-blue-500/10 text-blue-600">
                        <ThumbsUp className="w-3 h-3" />
                        {post.like_count}
                      </Badge>
                      <Badge variant="secondary" className="text-xs gap-1 bg-pink-500/10 text-pink-600">
                        <Heart className="w-3 h-3" />
                        {post.love_count}
                      </Badge>
                      <Badge variant="secondary" className="text-xs gap-1 bg-yellow-500/10 text-yellow-600">
                        <Star className="w-3 h-3" />
                        {post.star_count}
                      </Badge>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-primary">{post.total_reactions}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default ReactionAnalytics;

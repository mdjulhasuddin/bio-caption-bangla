import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { BarChart3, TrendingUp } from "lucide-react";

interface UsageStat {
  platform: string;
  topic: string;
  count: number;
}

const FallbackAnalytics = () => {
  const [stats, setStats] = useState<UsageStat[]>([]);
  const [totalUsage, setTotalUsage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [todayUsage, setTodayUsage] = useState(0);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      // Get all usage records
      const { data, error } = await supabase
        .from("fallback_usage")
        .select("platform, topic, created_at");

      if (error) throw error;

      // Calculate stats
      const statsMap = new Map<string, number>();
      let today = 0;
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      data?.forEach(record => {
        const key = `${record.platform}|${record.topic}`;
        statsMap.set(key, (statsMap.get(key) || 0) + 1);

        if (new Date(record.created_at) >= todayStart) {
          today++;
        }
      });

      const statsArray = Array.from(statsMap.entries())
        .map(([key, count]) => {
          const [platform, topic] = key.split("|");
          return { platform, topic, count };
        })
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      setStats(statsArray);
      setTotalUsage(data?.length || 0);
      setTodayUsage(today);
    } catch (error) {
      console.error("Error fetching analytics:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
          <BarChart3 className="w-5 h-5 text-blue-500" />
        </div>
        <div>
          <h3 className="font-semibold text-foreground">ফলব্যাক ব্যবহার অ্যানালিটিক্স</h3>
          <p className="text-sm text-muted-foreground">কতবার ফলব্যাক বায়ো দেখানো হয়েছে</p>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-secondary/30 rounded-lg p-4">
          <p className="text-2xl font-bold text-foreground">{totalUsage}</p>
          <p className="text-sm text-muted-foreground">মোট ব্যবহার</p>
        </div>
        <div className="bg-green-500/10 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-green-500" />
            <p className="text-2xl font-bold text-green-600">{todayUsage}</p>
          </div>
          <p className="text-sm text-muted-foreground">আজকের ব্যবহার</p>
        </div>
      </div>

      {/* Top Usage */}
      {loading ? (
        <p className="text-muted-foreground text-center py-4">লোড হচ্ছে...</p>
      ) : stats.length === 0 ? (
        <p className="text-muted-foreground text-center py-4">কোন ডেটা নেই</p>
      ) : (
        <div className="space-y-3">
          <h4 className="text-sm font-medium text-foreground">সবচেয়ে বেশি ব্যবহৃত</h4>
          {stats.map((stat, index) => (
            <div 
              key={`${stat.platform}-${stat.topic}`}
              className="flex items-center justify-between p-3 bg-secondary/20 rounded-lg"
            >
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-muted-foreground w-6">
                  #{index + 1}
                </span>
                <Badge variant="secondary">{stat.platform}</Badge>
                <Badge variant="outline">{stat.topic}</Badge>
              </div>
              <span className="font-semibold text-foreground">{stat.count}x</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default FallbackAnalytics;

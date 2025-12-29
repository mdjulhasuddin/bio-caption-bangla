import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { usePlatforms, useMoodsByPlatformId, useMoods } from "@/hooks/usePlatformsAndMoods";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Trash2, Search, MessageSquare, Sparkles, Loader2 } from "lucide-react";

interface FallbackBio {
  id: string;
  platform: string;
  topic: string;
  content: string;
  language: string;
  created_at: string;
}

const FallbackBioManager = () => {
  const { data: platforms = [], isLoading: platformsLoading } = usePlatforms();
  const { data: allMoods = [] } = useMoods();
  const { toast } = useToast();
  const [bios, setBios] = useState<FallbackBio[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingBio, setEditingBio] = useState<FallbackBio | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [selectedPlatformId, setSelectedPlatformId] = useState("");
  const [topic, setTopic] = useState("");
  const [content, setContent] = useState("");

  // Fetch moods for selected platform in form
  const { data: platformMoods = [], isLoading: moodsLoading } = useMoodsByPlatformId(selectedPlatformId || null);

  // Filter state
  const [filterPlatform, setFilterPlatform] = useState<string>("all");
  const [filterTopic, setFilterTopic] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Bulk generate state
  const [isBulkDialogOpen, setIsBulkDialogOpen] = useState(false);
  const [bulkPlatform, setBulkPlatform] = useState("");
  const [bulkTopic, setBulkTopic] = useState("");
  const [bulkCount, setBulkCount] = useState(10);
  const [bulkGenerating, setBulkGenerating] = useState(false);

  // Stats
  const [stats, setStats] = useState<{platform: string; topic: string; count: number}[]>([]);

  useEffect(() => {
    fetchBios();
    fetchStats();
  }, [filterPlatform, filterTopic]);

  const fetchBios = async () => {
    try {
      let query = supabase
        .from("fallback_bios")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);

      if (filterPlatform && filterPlatform !== "all") {
        query = query.eq("platform", filterPlatform);
      }
      if (filterTopic && filterTopic !== "all") {
        query = query.eq("topic", filterTopic);
      }

      const { data, error } = await query;
      if (error) throw error;
      setBios(data || []);
    } catch (error) {
      console.error("Error fetching bios:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const { data, error } = await supabase
        .from("fallback_bios")
        .select("platform, topic");

      if (error) throw error;

      const statsMap = new Map<string, number>();
      data?.forEach(bio => {
        const key = `${bio.platform}|${bio.topic}`;
        statsMap.set(key, (statsMap.get(key) || 0) + 1);
      });

      const statsArray = Array.from(statsMap.entries()).map(([key, count]) => {
        const [platform, topic] = key.split("|");
        return { platform, topic, count };
      });

      setStats(statsArray);
    } catch (error) {
      console.error("Error fetching stats:", error);
    }
  };

  const handleOpenDialog = (bio?: FallbackBio) => {
    if (bio) {
      setEditingBio(bio);
      // Find platform by name and set the ID
      const platform = platforms.find(p => p.name === bio.platform);
      setSelectedPlatformId(platform?.id || "");
      setTopic(bio.topic);
      setContent(bio.content);
    } else {
      setEditingBio(null);
      setSelectedPlatformId("");
      setTopic("");
      setContent("");
    }
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingBio(null);
    setSelectedPlatformId("");
    setTopic("");
    setContent("");
  };

  const normalizeKey = (v: string) => v.trim().toLowerCase();

  const handleSave = async () => {
    const selectedPlatform = platforms.find(p => p.id === selectedPlatformId);
    const topicKey = normalizeKey(topic);
    const platformKey = normalizeKey(selectedPlatform?.name || "");

    if (!selectedPlatform || !topicKey || !content.trim()) {
      toast({
        title: "সমস্যা হয়েছে",
        description: "সব ফিল্ড পূরণ করুন",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);

    try {
      if (editingBio) {
        const { error } = await supabase
          .from("fallback_bios")
          .update({ platform: platformKey, topic: topicKey, content: content.trim() })
          .eq("id", editingBio.id);

        if (error) throw error;

        toast({
          title: "সফল!",
          description: "বায়ো আপডেট হয়েছে",
        });
      } else {
        const { error } = await supabase
          .from("fallback_bios")
          .insert([{ platform: platformKey, topic: topicKey, content: content.trim(), language: "bn" }]);

        if (error) throw error;

        toast({
          title: "সফল!",
          description: "নতুন বায়ো যোগ হয়েছে",
        });
      }

      handleCloseDialog();
      fetchBios();
      fetchStats();
    } catch (error) {
      console.error("Error saving bio:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "বায়ো সেভ করতে সমস্যা হয়েছে",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("আপনি কি এই বায়ো ডিলিট করতে চান?")) return;

    try {
      const { error } = await supabase
        .from("fallback_bios")
        .delete()
        .eq("id", id);

      if (error) throw error;

      toast({
        title: "সফল!",
        description: "বায়ো ডিলিট হয়েছে",
      });

      fetchBios();
      fetchStats();
    } catch (error) {
      console.error("Error deleting bio:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "বায়ো ডিলিট করতে সমস্যা হয়েছে",
        variant: "destructive",
      });
    }
  };

  const handleBulkGenerate = async () => {
    if (!bulkPlatform || !bulkTopic) {
      toast({
        title: "সমস্যা হয়েছে",
        description: "প্ল্যাটফর্ম ও টপিক নির্বাচন করুন",
        variant: "destructive",
      });
      return;
    }

    setBulkGenerating(true);

    try {
      const { data, error } = await supabase.functions.invoke("bulk-generate-bios", {
        body: { platform: bulkPlatform, topic: bulkTopic, count: bulkCount }
      });

      if (error) throw error;

      toast({
        title: "সফল!",
        description: `${data?.generated || 0}টি বায়ো জেনারেট হয়েছে`,
      });

      setIsBulkDialogOpen(false);
      fetchBios();
      fetchStats();
    } catch (error) {
      console.error("Error bulk generating:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "বাল্ক জেনারেট করতে সমস্যা হয়েছে",
        variant: "destructive",
      });
    } finally {
      setBulkGenerating(false);
    }
  };

  const filteredBios = bios.filter(bio =>
    searchQuery ? bio.content.toLowerCase().includes(searchQuery.toLowerCase()) : true
  );

  const totalBios = stats.reduce((sum, s) => sum + s.count, 0);

  return (
    <div className="bg-card rounded-xl border border-border p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
            <MessageSquare className="w-5 h-5 text-primary" />
          </div>
          <div className="min-w-0">
            <h3 className="font-semibold text-foreground text-sm sm:text-base">ফলব্যাক বায়ো ম্যানেজার</h3>
            <p className="text-xs sm:text-sm text-muted-foreground">মোট {totalBios}টি বায়ো</p>
          </div>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <Button variant="outline" size="sm" onClick={() => setIsBulkDialogOpen(true)} className="flex-1 sm:flex-none text-xs sm:text-sm">
            <Sparkles className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
            বাল্ক জেনারেট
          </Button>
          <Button variant="hero" size="sm" onClick={() => handleOpenDialog()} className="flex-1 sm:flex-none text-xs sm:text-sm">
            <Plus className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
            নতুন বায়ো
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="বায়ো খুঁজুন..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 text-sm"
          />
        </div>
        <Select value={filterPlatform} onValueChange={setFilterPlatform}>
          <SelectTrigger className="text-sm">
            <SelectValue placeholder="প্ল্যাটফর্ম" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">সব প্ল্যাটফর্ম</SelectItem>
            {platforms.map(p => (
              <SelectItem key={p.id} value={p.name}>{p.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterTopic} onValueChange={setFilterTopic}>
          <SelectTrigger className="text-sm">
            <SelectValue placeholder="টপিক" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">সব টপিক</SelectItem>
            {allMoods.map(t => (
              <SelectItem key={t.id} value={t.name}>{t.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Bios List */}
      {loading ? (
        <p className="text-muted-foreground text-center py-8">লোড হচ্ছে...</p>
      ) : filteredBios.length === 0 ? (
        <p className="text-muted-foreground text-center py-8">কোন বায়ো পাওয়া যায়নি</p>
      ) : (
        <>
          {/* Mobile: Card View */}
          <div className="block lg:hidden space-y-3 max-h-[400px] overflow-y-auto">
            {filteredBios.map((bio) => (
              <div key={bio.id} className="p-3 border rounded-lg bg-card/50 space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="secondary" className="text-xs">{bio.platform}</Badge>
                  <Badge variant="outline" className="text-xs">{bio.topic}</Badge>
                </div>
                <p className="text-sm text-foreground line-clamp-2">{bio.content}</p>
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="sm" onClick={() => handleOpenDialog(bio)}>
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="text-destructive hover:text-destructive"
                    onClick={() => handleDelete(bio.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop: Table View */}
          <div className="hidden lg:block overflow-x-auto max-h-[400px] overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>প্ল্যাটফর্ম</TableHead>
                  <TableHead>টপিক</TableHead>
                  <TableHead className="max-w-xs">বায়ো</TableHead>
                  <TableHead className="text-right">অ্যাকশন</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredBios.map((bio) => (
                  <TableRow key={bio.id}>
                    <TableCell>
                      <Badge variant="secondary">{bio.platform}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{bio.topic}</Badge>
                    </TableCell>
                    <TableCell className="max-w-xs truncate">{bio.content}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => handleOpenDialog(bio)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleDelete(bio.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingBio ? "বায়ো এডিট করুন" : "নতুন বায়ো যোগ করুন"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm">প্ল্যাটফর্ম</Label>
                <Select value={selectedPlatformId} onValueChange={(value) => {
                  setSelectedPlatformId(value);
                  setTopic(""); // Reset topic when platform changes
                }}>
                  <SelectTrigger>
                    <SelectValue placeholder="নির্বাচন করুন" />
                  </SelectTrigger>
                  <SelectContent>
                    {platforms.map(p => (
                      <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>টপিক</Label>
                <Select value={topic} onValueChange={setTopic} disabled={!selectedPlatformId || moodsLoading}>
                  <SelectTrigger>
                    <SelectValue placeholder={moodsLoading ? "লোড হচ্ছে..." : "নির্বাচন করুন"} />
                  </SelectTrigger>
                  <SelectContent>
                    {platformMoods.map(t => (
                      <SelectItem key={t.id} value={t.name}>{t.emoji} {t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>বায়ো কনটেন্ট</Label>
              <Textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="বায়ো লিখুন..."
                rows={4}
              />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={handleCloseDialog}>বাতিল</Button>
              <Button variant="hero" onClick={handleSave} disabled={saving}>
                {saving ? "সেভ হচ্ছে..." : "সেভ করুন"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Bulk Generate Dialog */}
      <Dialog open={isBulkDialogOpen} onOpenChange={setIsBulkDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>AI দিয়ে বাল্ক বায়ো জেনারেট</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm">প্ল্যাটফর্ম</Label>
                <Select value={bulkPlatform} onValueChange={setBulkPlatform}>
                  <SelectTrigger>
                    <SelectValue placeholder="নির্বাচন করুন" />
                  </SelectTrigger>
                  <SelectContent>
                    {platforms.map(p => (
                      <SelectItem key={p.id} value={p.name}>{p.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>টপিক</Label>
                <Select value={bulkTopic} onValueChange={setBulkTopic}>
                  <SelectTrigger>
                    <SelectValue placeholder="নির্বাচন করুন" />
                  </SelectTrigger>
                  <SelectContent>
                    {allMoods.map(t => (
                      <SelectItem key={t.id} value={t.name}>{t.emoji} {t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>কতগুলো বায়ো জেনারেট করবেন?</Label>
              <Input
                type="number"
                value={bulkCount}
                onChange={(e) => setBulkCount(Math.min(100, Math.max(1, parseInt(e.target.value) || 10)))}
                min={1}
                max={100}
              />
              <p className="text-xs text-muted-foreground mt-1">সর্বোচ্চ ১০০টি</p>
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setIsBulkDialogOpen(false)}>বাতিল</Button>
              <Button variant="hero" onClick={handleBulkGenerate} disabled={bulkGenerating}>
                {bulkGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    জেনারেট হচ্ছে...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    জেনারেট করুন
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default FallbackBioManager;

import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  MessageSquare, 
  Globe, 
  User, 
  Calendar,
  Eye,
  Trash2,
  RefreshCw
} from "lucide-react";

interface UserStatus {
  id: string;
  content: string;
  platform: string | null;
  mood: string | null;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
  user_id: string;
  profiles?: {
    display_name: string | null;
  } | null;
}

const UserStatusManager = () => {
  const { toast } = useToast();
  const [statuses, setStatuses] = useState<UserStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<UserStatus | null>(null);
  const [publishing, setPublishing] = useState<string | null>(null);

  useEffect(() => {
    fetchStatuses();
  }, []);

  const fetchStatuses = async () => {
    setLoading(true);
    try {
      // First fetch all statuses
      const { data: statusData, error: statusError } = await supabase
        .from("user_statuses")
        .select("*")
        .order("created_at", { ascending: false });

      if (statusError) throw statusError;

      // Then fetch profiles for each unique user_id
      const userIds = [...new Set(statusData?.map(s => s.user_id) || [])];
      
      let profilesMap: Record<string, { display_name: string | null }> = {};
      
      if (userIds.length > 0) {
        const { data: profilesData } = await supabase
          .from("profiles")
          .select("user_id, display_name")
          .in("user_id", userIds);
        
        profilesData?.forEach(p => {
          profilesMap[p.user_id] = { display_name: p.display_name };
        });
      }

      // Combine data
      const combinedData: UserStatus[] = (statusData || []).map(status => ({
        ...status,
        profiles: profilesMap[status.user_id] || null,
      }));

      setStatuses(combinedData);
    } catch (error) {
      console.error("Error fetching statuses:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "স্ট্যাটাস লোড করতে সমস্যা হয়েছে",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async (statusId: string) => {
    setPublishing(statusId);
    try {
      const { error } = await supabase
        .from("user_statuses")
        .update({
          is_published: true,
          published_at: new Date().toISOString(),
        })
        .eq("id", statusId);

      if (error) throw error;

      toast({
        title: "সফল!",
        description: "স্ট্যাটাস পাবলিশ হয়েছে",
      });

      fetchStatuses();
    } catch (error) {
      console.error("Error publishing status:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "স্ট্যাটাস পাবলিশ করতে সমস্যা হয়েছে",
        variant: "destructive",
      });
    } finally {
      setPublishing(null);
    }
  };

  const handleUnpublish = async (statusId: string) => {
    setPublishing(statusId);
    try {
      const { error } = await supabase
        .from("user_statuses")
        .update({
          is_published: false,
          published_at: null,
        })
        .eq("id", statusId);

      if (error) throw error;

      toast({
        title: "সফল!",
        description: "স্ট্যাটাস আনপাবলিশ হয়েছে",
      });

      fetchStatuses();
    } catch (error) {
      console.error("Error unpublishing status:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "স্ট্যাটাস আনপাবলিশ করতে সমস্যা হয়েছে",
        variant: "destructive",
      });
    } finally {
      setPublishing(null);
    }
  };

  const handleDelete = async (statusId: string) => {
    if (!confirm("আপনি কি এই স্ট্যাটাস ডিলিট করতে চান?")) return;

    try {
      const { error } = await supabase
        .from("user_statuses")
        .delete()
        .eq("id", statusId);

      if (error) throw error;

      toast({
        title: "সফল!",
        description: "স্ট্যাটাস ডিলিট হয়েছে",
      });

      fetchStatuses();
    } catch (error) {
      console.error("Error deleting status:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "স্ট্যাটাস ডিলিট করতে সমস্যা হয়েছে",
        variant: "destructive",
      });
    }
  };

  const viewStatus = (status: UserStatus) => {
    setSelectedStatus(status);
    setIsDialogOpen(true);
  };

  const publishedCount = statuses.filter(s => s.is_published).length;
  const unpublishedCount = statuses.filter(s => !s.is_published).length;

  return (
    <>
      <Card className="col-span-1 lg:col-span-2">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="text-lg font-bengali flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-primary" />
            ইউজার স্ট্যাটাস
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs">
              মোট: {statuses.length}
            </Badge>
            <Badge variant="default" className="text-xs bg-green-500/20 text-green-600 hover:bg-green-500/30">
              পাবলিশড: {publishedCount}
            </Badge>
            <Button variant="ghost" size="sm" onClick={fetchStatuses} disabled={loading}>
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-muted-foreground text-center py-8">লোড হচ্ছে...</p>
          ) : statuses.length === 0 ? (
            <div className="text-center py-8">
              <MessageSquare className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">কোন স্ট্যাটাস নেই</p>
            </div>
          ) : (
            <ScrollArea className="h-[400px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ইউজার</TableHead>
                    <TableHead>স্ট্যাটাস</TableHead>
                    <TableHead>প্ল্যাটফর্ম</TableHead>
                    <TableHead>অবস্থা</TableHead>
                    <TableHead>তারিখ</TableHead>
                    <TableHead className="text-right">অ্যাকশন</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {statuses.map((status) => (
                    <TableRow key={status.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm">
                            {status.profiles?.display_name || "Unknown"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm line-clamp-2 max-w-[200px]">
                          {status.content}
                        </p>
                      </TableCell>
                      <TableCell>
                        {status.platform && (
                          <Badge variant="outline" className="text-xs">
                            {status.platform}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {status.is_published ? (
                          <Badge className="bg-green-500/20 text-green-600 hover:bg-green-500/30">
                            <Globe className="w-3 h-3 mr-1" />
                            পাবলিশড
                          </Badge>
                        ) : (
                          <Badge variant="secondary">
                            ড্রাফট
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(status.created_at).toLocaleDateString("bn-BD")}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => viewStatus(status)}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          {status.is_published ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleUnpublish(status.id)}
                              disabled={publishing === status.id}
                            >
                              <Globe className="w-4 h-4 text-yellow-500" />
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handlePublish(status.id)}
                              disabled={publishing === status.id}
                              className="text-green-600 hover:text-green-700"
                            >
                              <Globe className="w-4 h-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive"
                            onClick={() => handleDelete(status.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Status Detail Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-bengali flex items-center gap-2">
              <MessageSquare className="w-5 h-5" />
              স্ট্যাটাস বিস্তারিত
            </DialogTitle>
          </DialogHeader>
          {selectedStatus && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <User className="w-4 h-4" />
                <span>{selectedStatus.profiles?.display_name || "Unknown User"}</span>
                <span>•</span>
                <Calendar className="w-4 h-4" />
                <span>{new Date(selectedStatus.created_at).toLocaleDateString("bn-BD")}</span>
              </div>

              <div className="flex gap-2">
                {selectedStatus.platform && (
                  <Badge variant="outline">{selectedStatus.platform}</Badge>
                )}
                {selectedStatus.mood && (
                  <Badge variant="secondary">{selectedStatus.mood}</Badge>
                )}
                {selectedStatus.is_published ? (
                  <Badge className="bg-green-500/20 text-green-600">পাবলিশড</Badge>
                ) : (
                  <Badge variant="secondary">ড্রাফট</Badge>
                )}
              </div>

              <div className="bg-secondary/30 rounded-lg p-4">
                <p className="text-foreground whitespace-pre-wrap">
                  {selectedStatus.content}
                </p>
              </div>

              <div className="flex justify-end gap-2">
                {selectedStatus.is_published ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      handleUnpublish(selectedStatus.id);
                      setIsDialogOpen(false);
                    }}
                  >
                    <Globe className="w-4 h-4 mr-2" />
                    আনপাবলিশ করুন
                  </Button>
                ) : (
                  <Button
                    variant="hero"
                    onClick={() => {
                      handlePublish(selectedStatus.id);
                      setIsDialogOpen(false);
                    }}
                  >
                    <Globe className="w-4 h-4 mr-2" />
                    পাবলিশ করুন
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default UserStatusManager;

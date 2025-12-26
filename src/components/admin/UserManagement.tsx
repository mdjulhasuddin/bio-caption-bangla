import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Users, 
  Search, 
  Settings, 
  Trash2, 
  ImageIcon, 
  Eye, 
  X,
  Loader2,
  CheckCircle,
  XCircle,
  Download,
  RefreshCw
} from "lucide-react";
import { format } from "date-fns";

interface UserProfile {
  id: string;
  user_id: string;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  website: string | null;
  location: string | null;
  created_at: string;
  can_generate_images: boolean;
  custom_image_limit: number | null;
}

interface UserImage {
  id: string;
  bio_text: string;
  image_url: string | null;
  platform: string | null;
  created_at: string;
}

const UserManagement = () => {
  const { toast } = useToast();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [userImages, setUserImages] = useState<UserImage[]>([]);
  const [isLoadingImages, setIsLoadingImages] = useState(false);
  const [showUserDialog, setShowUserDialog] = useState(false);
  const [showImageDialog, setShowImageDialog] = useState(false);
  const [selectedImage, setSelectedImage] = useState<UserImage | null>(null);
  const [customLimit, setCustomLimit] = useState<string>("");
  
  // Bulk selection state
  const [selectedUserIds, setSelectedUserIds] = useState<Set<string>>(new Set());
  const [isBulkProcessing, setIsBulkProcessing] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setUsers(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to fetch users",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchUserImages = async (userId: string) => {
    setIsLoadingImages(true);
    try {
      const { data, error } = await supabase
        .from("image_generations")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setUserImages(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to fetch user images",
        variant: "destructive",
      });
    } finally {
      setIsLoadingImages(false);
    }
  };

  const handleViewUser = async (user: UserProfile) => {
    setSelectedUser(user);
    setCustomLimit(user.custom_image_limit?.toString() || "");
    setShowUserDialog(true);
    await fetchUserImages(user.user_id);
  };

  const handleToggleImagePermission = async (user: UserProfile) => {
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ can_generate_images: !user.can_generate_images })
        .eq("id", user.id);

      if (error) throw error;

      setUsers(users.map(u => 
        u.id === user.id 
          ? { ...u, can_generate_images: !u.can_generate_images } 
          : u
      ));

      if (selectedUser?.id === user.id) {
        setSelectedUser({ ...selectedUser, can_generate_images: !selectedUser.can_generate_images });
      }

      toast({
        title: "সফল",
        description: `ইউজারের ইমেজ তৈরির অনুমতি ${!user.can_generate_images ? 'চালু' : 'বন্ধ'} করা হয়েছে`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update permission",
        variant: "destructive",
      });
    }
  };

  const handleUpdateCustomLimit = async () => {
    if (!selectedUser) return;

    try {
      const limitValue = customLimit ? parseInt(customLimit) : null;
      
      const { error } = await supabase
        .from("profiles")
        .update({ custom_image_limit: limitValue })
        .eq("id", selectedUser.id);

      if (error) throw error;

      setUsers(users.map(u => 
        u.id === selectedUser.id 
          ? { ...u, custom_image_limit: limitValue } 
          : u
      ));
      setSelectedUser({ ...selectedUser, custom_image_limit: limitValue });

      toast({
        title: "সফল",
        description: limitValue 
          ? `কাস্টম লিমিট ${limitValue} সেট করা হয়েছে` 
          : "কাস্টম লিমিট সরানো হয়েছে",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update limit",
        variant: "destructive",
      });
    }
  };

  const handleDeleteImage = async (imageId: string) => {
    try {
      const { error } = await supabase
        .from("image_generations")
        .delete()
        .eq("id", imageId);

      if (error) throw error;

      setUserImages(userImages.filter(img => img.id !== imageId));
      setSelectedImage(null);
      setShowImageDialog(false);

      toast({
        title: "সফল",
        description: "ইমেজ ডিলিট করা হয়েছে",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete image",
        variant: "destructive",
      });
    }
  };

  const handleDeleteAllUserImages = async () => {
    if (!selectedUser) return;

    try {
      const { error } = await supabase
        .from("image_generations")
        .delete()
        .eq("user_id", selectedUser.user_id);

      if (error) throw error;

      setUserImages([]);
      toast({
        title: "সফল",
        description: "সব ইমেজ ডিলিট করা হয়েছে",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete images",
        variant: "destructive",
      });
    }
  };

  const handleDeleteUser = async () => {
    if (!selectedUser) return;

    try {
      // First delete all user's images
      await supabase
        .from("image_generations")
        .delete()
        .eq("user_id", selectedUser.user_id);

      // Then delete the profile
      const { error } = await supabase
        .from("profiles")
        .delete()
        .eq("id", selectedUser.id);

      if (error) throw error;

      setUsers(users.filter(u => u.id !== selectedUser.id));
      setShowUserDialog(false);
      setSelectedUser(null);

      toast({
        title: "সফল",
        description: "ইউজার প্রোফাইল ডিলিট করা হয়েছে",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete user",
        variant: "destructive",
      });
    }
  };

  const filteredUsers = users.filter(user => 
    (user.display_name?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
    user.user_id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getInitials = (name: string | null) => {
    if (!name) return "U";
    return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
  };

  // Bulk selection handlers
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedUserIds(new Set(filteredUsers.map(u => u.id)));
    } else {
      setSelectedUserIds(new Set());
    }
  };

  const handleSelectUser = (userId: string, checked: boolean) => {
    const newSelection = new Set(selectedUserIds);
    if (checked) {
      newSelection.add(userId);
    } else {
      newSelection.delete(userId);
    }
    setSelectedUserIds(newSelection);
  };

  const isAllSelected = filteredUsers.length > 0 && filteredUsers.every(u => selectedUserIds.has(u.id));
  const isSomeSelected = selectedUserIds.size > 0;

  // Bulk action handlers
  const handleBulkEnableImages = async () => {
    if (selectedUserIds.size === 0) return;
    setIsBulkProcessing(true);

    try {
      const userIdsArray = Array.from(selectedUserIds);
      
      const { error } = await supabase
        .from("profiles")
        .update({ can_generate_images: true })
        .in("id", userIdsArray);

      if (error) throw error;

      setUsers(users.map(u => 
        selectedUserIds.has(u.id) ? { ...u, can_generate_images: true } : u
      ));
      setSelectedUserIds(new Set());

      toast({
        title: "সফল",
        description: `${userIdsArray.length}টি ইউজারের ইমেজ অনুমতি চালু করা হয়েছে`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update permissions",
        variant: "destructive",
      });
    } finally {
      setIsBulkProcessing(false);
    }
  };

  const handleBulkDisableImages = async () => {
    if (selectedUserIds.size === 0) return;
    setIsBulkProcessing(true);

    try {
      const userIdsArray = Array.from(selectedUserIds);
      
      const { error } = await supabase
        .from("profiles")
        .update({ can_generate_images: false })
        .in("id", userIdsArray);

      if (error) throw error;

      setUsers(users.map(u => 
        selectedUserIds.has(u.id) ? { ...u, can_generate_images: false } : u
      ));
      setSelectedUserIds(new Set());

      toast({
        title: "সফল",
        description: `${userIdsArray.length}টি ইউজারের ইমেজ অনুমতি বন্ধ করা হয়েছে`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update permissions",
        variant: "destructive",
      });
    } finally {
      setIsBulkProcessing(false);
    }
  };

  const handleBulkSetLimit = async (limit: number | null) => {
    if (selectedUserIds.size === 0) return;
    setIsBulkProcessing(true);

    try {
      const userIdsArray = Array.from(selectedUserIds);
      
      const { error } = await supabase
        .from("profiles")
        .update({ custom_image_limit: limit })
        .in("id", userIdsArray);

      if (error) throw error;

      setUsers(users.map(u => 
        selectedUserIds.has(u.id) ? { ...u, custom_image_limit: limit } : u
      ));
      setSelectedUserIds(new Set());

      toast({
        title: "সফল",
        description: limit 
          ? `${userIdsArray.length}টি ইউজারের লিমিট ${limit} সেট করা হয়েছে`
          : `${userIdsArray.length}টি ইউজারের লিমিট ডিফল্টে রিসেট করা হয়েছে`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update limits",
        variant: "destructive",
      });
    } finally {
      setIsBulkProcessing(false);
    }
  };

  const handleBulkDeleteUsers = async () => {
    if (selectedUserIds.size === 0) return;
    setIsBulkProcessing(true);

    try {
      const userIdsArray = Array.from(selectedUserIds);
      const selectedProfiles = users.filter(u => selectedUserIds.has(u.id));
      const userIdsList = selectedProfiles.map(p => p.user_id);

      // Delete all images for selected users
      await supabase
        .from("image_generations")
        .delete()
        .in("user_id", userIdsList);

      // Delete profiles
      const { error } = await supabase
        .from("profiles")
        .delete()
        .in("id", userIdsArray);

      if (error) throw error;

      setUsers(users.filter(u => !selectedUserIds.has(u.id)));
      setSelectedUserIds(new Set());

      toast({
        title: "সফল",
        description: `${userIdsArray.length}টি ইউজার ডিলিট করা হয়েছে`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete users",
        variant: "destructive",
      });
    } finally {
      setIsBulkProcessing(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          ইউজার ম্যানেজমেন্ট
        </CardTitle>
        <CardDescription>সব ইউজার দেখুন এবং নিয়ন্ত্রণ করুন</CardDescription>
      </CardHeader>
      <CardContent>
        {/* Search and Refresh */}
        <div className="flex gap-2 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="ইউজার খুঁজুন..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button variant="outline" size="icon" onClick={fetchUsers}>
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
        </div>

        {/* Bulk Actions Bar */}
        {isSomeSelected && (
          <div className="flex flex-wrap items-center gap-2 mb-4 p-3 bg-muted/50 rounded-lg border">
            <span className="text-sm font-medium">
              {selectedUserIds.size}টি সিলেক্টেড
            </span>
            <div className="h-4 w-px bg-border" />
            <Button
              size="sm"
              variant="outline"
              onClick={handleBulkEnableImages}
              disabled={isBulkProcessing}
            >
              <CheckCircle className="h-4 w-4 mr-1" />
              অনুমতি চালু
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleBulkDisableImages}
              disabled={isBulkProcessing}
            >
              <XCircle className="h-4 w-4 mr-1" />
              অনুমতি বন্ধ
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleBulkSetLimit(5)}
              disabled={isBulkProcessing}
            >
              লিমিট ৫
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleBulkSetLimit(10)}
              disabled={isBulkProcessing}
            >
              লিমিট ১০
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleBulkSetLimit(null)}
              disabled={isBulkProcessing}
            >
              ডিফল্ট লিমিট
            </Button>
            <div className="h-4 w-px bg-border" />
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  size="sm"
                  variant="destructive"
                  disabled={isBulkProcessing}
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  ডিলিট
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    {selectedUserIds.size}টি ইউজার ডিলিট করবেন?
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    এই ইউজারদের প্রোফাইল এবং সব ইমেজ মুছে ফেলা হবে। এটি পূর্বাবস্থায় ফেরানো যাবে না।
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>বাতিল</AlertDialogCancel>
                  <AlertDialogAction onClick={handleBulkDeleteUsers}>
                    ডিলিট করুন
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setSelectedUserIds(new Set())}
            >
              <X className="h-4 w-4 mr-1" />
              বাতিল
            </Button>
            {isBulkProcessing && (
              <Loader2 className="h-4 w-4 animate-spin ml-2" />
            )}
          </div>
        )}

        {/* Users Table */}
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <ScrollArea className="h-[400px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <Checkbox
                      checked={isAllSelected}
                      onCheckedChange={handleSelectAll}
                      aria-label="সব সিলেক্ট করুন"
                    />
                  </TableHead>
                  <TableHead>ইউজার</TableHead>
                  <TableHead>ইমেজ অনুমতি</TableHead>
                  <TableHead>কাস্টম লিমিট</TableHead>
                  <TableHead>যোগদান</TableHead>
                  <TableHead className="text-right">অ্যাকশন</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                      কোনো ইউজার পাওয়া যায়নি
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map((user) => (
                    <TableRow key={user.id} className={selectedUserIds.has(user.id) ? "bg-muted/50" : ""}>
                      <TableCell>
                        <Checkbox
                          checked={selectedUserIds.has(user.id)}
                          onCheckedChange={(checked) => handleSelectUser(user.id, !!checked)}
                          aria-label={`${user.display_name || "ইউজার"} সিলেক্ট করুন`}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={user.avatar_url || ""} />
                            <AvatarFallback>{getInitials(user.display_name)}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">{user.display_name || "নাম নেই"}</p>
                            <p className="text-xs text-muted-foreground truncate max-w-[150px]">
                              {user.user_id.slice(0, 8)}...
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge 
                          variant={user.can_generate_images ? "default" : "destructive"}
                          className="cursor-pointer"
                          onClick={() => handleToggleImagePermission(user)}
                        >
                          {user.can_generate_images ? (
                            <><CheckCircle className="h-3 w-3 mr-1" /> চালু</>
                          ) : (
                            <><XCircle className="h-3 w-3 mr-1" /> বন্ধ</>
                          )}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {user.custom_image_limit ? (
                          <Badge variant="outline">{user.custom_image_limit}/দিন</Badge>
                        ) : (
                          <span className="text-muted-foreground text-sm">ডিফল্ট</span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {format(new Date(user.created_at), "dd MMM yyyy")}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewUser(user)}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          বিস্তারিত
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        )}

        {/* User Details Dialog */}
        <Dialog open={showUserDialog} onOpenChange={setShowUserDialog}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={selectedUser?.avatar_url || ""} />
                  <AvatarFallback>{getInitials(selectedUser?.display_name || null)}</AvatarFallback>
                </Avatar>
                <div>
                  <span>{selectedUser?.display_name || "নাম নেই"}</span>
                  <p className="text-sm font-normal text-muted-foreground">
                    {selectedUser?.user_id}
                  </p>
                </div>
              </DialogTitle>
              <DialogDescription>
                ইউজার প্রোফাইল এবং ইমেজ ম্যানেজ করুন
              </DialogDescription>
            </DialogHeader>

            <ScrollArea className="flex-1 pr-4">
              <div className="space-y-6">
                {/* User Info */}
                <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
                  <div>
                    <Label className="text-muted-foreground">লোকেশন</Label>
                    <p>{selectedUser?.location || "উল্লেখ নেই"}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">ওয়েবসাইট</Label>
                    <p>{selectedUser?.website || "উল্লেখ নেই"}</p>
                  </div>
                  <div className="col-span-2">
                    <Label className="text-muted-foreground">বায়ো</Label>
                    <p>{selectedUser?.bio || "উল্লেখ নেই"}</p>
                  </div>
                </div>

                {/* Permission Controls */}
                <div className="p-4 border rounded-lg space-y-4">
                  <h4 className="font-medium flex items-center gap-2">
                    <Settings className="h-4 w-4" />
                    পারমিশন সেটিংস
                  </h4>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>ইমেজ তৈরির অনুমতি</Label>
                      <p className="text-sm text-muted-foreground">
                        এই ইউজার ইমেজ তৈরি করতে পারবে কিনা
                      </p>
                    </div>
                    <Switch
                      checked={selectedUser?.can_generate_images || false}
                      onCheckedChange={() => selectedUser && handleToggleImagePermission(selectedUser)}
                    />
                  </div>

                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <Label>কাস্টম দৈনিক লিমিট</Label>
                      <Input
                        type="number"
                        placeholder="ডিফল্ট লিমিট ব্যবহার হবে"
                        value={customLimit}
                        onChange={(e) => setCustomLimit(e.target.value)}
                      />
                    </div>
                    <Button onClick={handleUpdateCustomLimit}>
                      সেভ করুন
                    </Button>
                  </div>
                </div>

                {/* User Images */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium flex items-center gap-2">
                      <ImageIcon className="h-4 w-4" />
                      তৈরি করা ইমেজ ({userImages.length})
                    </h4>
                    {userImages.length > 0 && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="destructive" size="sm">
                            <Trash2 className="h-4 w-4 mr-1" />
                            সব ডিলিট
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>সব ইমেজ ডিলিট করবেন?</AlertDialogTitle>
                            <AlertDialogDescription>
                              এই ইউজারের সব তৈরি করা ইমেজ মুছে ফেলা হবে। এটি পূর্বাবস্থায় ফেরানো যাবে না।
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>বাতিল</AlertDialogCancel>
                            <AlertDialogAction onClick={handleDeleteAllUserImages}>
                              ডিলিট করুন
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                  </div>

                  {isLoadingImages ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
                  ) : userImages.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">
                      কোনো ইমেজ নেই
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      {userImages.map((image) => (
                        <div
                          key={image.id}
                          className="relative group cursor-pointer rounded-lg overflow-hidden border"
                          onClick={() => {
                            setSelectedImage(image);
                            setShowImageDialog(true);
                          }}
                        >
                          {image.image_url ? (
                            <img
                              src={image.image_url}
                              alt="Generated"
                              className="w-full aspect-square object-cover"
                            />
                          ) : (
                            <div className="w-full aspect-square bg-muted flex items-center justify-center">
                              <ImageIcon className="h-8 w-8 text-muted-foreground" />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <Eye className="h-6 w-6 text-white" />
                          </div>
                          <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 to-transparent">
                            <p className="text-white text-xs truncate">{image.platform || "Unknown"}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </ScrollArea>

            <DialogFooter className="mt-4 pt-4 border-t">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive">
                    <Trash2 className="h-4 w-4 mr-2" />
                    প্রোফাইল ডিলিট করুন
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>প্রোফাইল ডিলিট করবেন?</AlertDialogTitle>
                    <AlertDialogDescription>
                      এই ইউজারের প্রোফাইল এবং সব ইমেজ মুছে ফেলা হবে। এটি পূর্বাবস্থায় ফেরানো যাবে না।
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>বাতিল</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDeleteUser}>
                      ডিলিট করুন
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
              <Button variant="outline" onClick={() => setShowUserDialog(false)}>
                বন্ধ করুন
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Image Preview Dialog */}
        <Dialog open={showImageDialog} onOpenChange={setShowImageDialog}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>ইমেজ প্রিভিউ</DialogTitle>
            </DialogHeader>
            {selectedImage && (
              <div className="space-y-4">
                {selectedImage.image_url ? (
                  <img
                    src={selectedImage.image_url}
                    alt="Preview"
                    className="w-full rounded-lg"
                  />
                ) : (
                  <div className="w-full aspect-video bg-muted rounded-lg flex items-center justify-center">
                    <ImageIcon className="h-12 w-12 text-muted-foreground" />
                  </div>
                )}
                <div className="p-3 bg-muted rounded-lg">
                  <p className="text-sm">{selectedImage.bio_text}</p>
                </div>
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>প্ল্যাটফর্ম: {selectedImage.platform || "Unknown"}</span>
                  <span>{format(new Date(selectedImage.created_at), "dd MMM yyyy, hh:mm a")}</span>
                </div>
              </div>
            )}
            <DialogFooter>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive">
                    <Trash2 className="h-4 w-4 mr-2" />
                    ডিলিট
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>ইমেজ ডিলিট করবেন?</AlertDialogTitle>
                    <AlertDialogDescription>
                      এই ইমেজটি মুছে ফেলা হবে। এটি পূর্বাবস্থায় ফেরানো যাবে না।
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>বাতিল</AlertDialogCancel>
                    <AlertDialogAction onClick={() => selectedImage && handleDeleteImage(selectedImage.id)}>
                      ডিলিট করুন
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
              {selectedImage?.image_url && (
                <Button variant="outline" asChild>
                  <a href={selectedImage.image_url} download target="_blank">
                    <Download className="h-4 w-4 mr-2" />
                    ডাউনলোড
                  </a>
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
};

export default UserManagement;

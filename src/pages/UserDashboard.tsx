import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { 
  User, 
  Edit2, 
  Save, 
  Plus, 
  Trash2, 
  FileText, 
  Camera, 
  LogOut,
  MapPin,
  Globe,
  Loader2,
  ImageIcon,
  Download,
  X,
  ZoomIn
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Label } from "@/components/ui/label";

interface Profile {
  id: string;
  user_id: string;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  website: string | null;
  location: string | null;
}

interface UserStatus {
  id: string;
  content: string;
  platform: string | null;
  mood: string | null;
  created_at: string;
}

interface GeneratedImage {
  id: string;
  bio_text: string;
  image_url: string | null;
  platform: string | null;
  created_at: string;
}

const UserDashboard = () => {
  const { user, loading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [profile, setProfile] = useState<Profile | null>(null);
const [statuses, setStatuses] = useState<UserStatus[]>([]);
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isLoadingStatuses, setIsLoadingStatuses] = useState(true);
const [isLoadingImages, setIsLoadingImages] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedImage, setSelectedImage] = useState<GeneratedImage | null>(null);
  
  // Edit form state
  const [editForm, setEditForm] = useState({
    display_name: "",
    bio: "",
    website: "",
    location: "",
  });
  
  // New status form
  const [newStatus, setNewStatus] = useState("");
  const [isAddingStatus, setIsAddingStatus] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth");
    }
  }, [user, authLoading, navigate]);

useEffect(() => {
    if (user) {
      fetchProfile();
      fetchStatuses();
      fetchGeneratedImages();
    }
  }, [user]);

  const fetchProfile = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();
      
      if (error && error.code !== "PGRST116") {
        console.error("Error fetching profile:", error);
        return;
      }
      
      if (data) {
        setProfile(data);
        setEditForm({
          display_name: data.display_name || "",
          bio: data.bio || "",
          website: data.website || "",
          location: data.location || "",
        });
      }
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setIsLoadingProfile(false);
    }
  };

const fetchStatuses = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from("user_statuses")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      
      if (error) {
        console.error("Error fetching statuses:", error);
        return;
      }
      
      setStatuses(data || []);
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setIsLoadingStatuses(false);
    }
  };

  const fetchGeneratedImages = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from("image_generations")
        .select("*")
        .eq("user_id", user.id)
        .not("image_url", "is", null)
        .order("created_at", { ascending: false });
      
      if (error) {
        console.error("Error fetching images:", error);
        return;
      }
      
      // Filter only valid image URLs (not truncated base64 or placeholder text)
      const validImages = (data || []).filter((img) => {
        if (!img.image_url) return false;
        // Valid if it's a proper URL (http/https) or a complete base64 data URL
        const isHttpUrl = img.image_url.startsWith("http://") || img.image_url.startsWith("https://");
        const isCompleteBase64 = img.image_url.startsWith("data:image/") && img.image_url.length > 1000;
        // Exclude placeholder values like "fallback-template" or "random-color"
        const isPlaceholder = img.image_url === "fallback-template" || img.image_url === "random-color";
        return (isHttpUrl || isCompleteBase64) && !isPlaceholder;
      });
      
      setGeneratedImages(validImages);
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setIsLoadingImages(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .upsert({
          user_id: user.id,
          display_name: editForm.display_name || null,
          bio: editForm.bio || null,
          website: editForm.website || null,
          location: editForm.location || null,
          updated_at: new Date().toISOString(),
        }, { onConflict: "user_id" });
      
      if (error) {
        toast({
          title: "সমস্যা হয়েছে",
          description: "প্রোফাইল সেভ করতে সমস্যা হয়েছে",
          variant: "destructive",
        });
        return;
      }
      
      toast({
        title: "সফল!",
        description: "প্রোফাইল আপডেট হয়েছে",
      });
      
      setIsEditing(false);
      fetchProfile();
    } catch (error) {
      console.error("Error:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "কিছু সমস্যা হয়েছে",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!user || !e.target.files || e.target.files.length === 0) return;

    const file = e.target.files[0];

    // Basic client-side guardrails (storage policies should still enforce this server-side)
    if (!file.type.startsWith("image/")) {
      toast({
        title: "সমস্যা হয়েছে",
        description: "শুধুমাত্র ছবি আপলোড করা যাবে",
        variant: "destructive",
      });
      return;
    }

    const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2MB
    if (file.size > MAX_AVATAR_BYTES) {
      toast({
        title: "ফাইল বড় হয়ে গেছে",
        description: "অনুগ্রহ করে ২MB-এর কম ছবি আপলোড করুন",
        variant: "destructive",
      });
      return;
    }

    const fileExt = file.name.split(".").pop()?.toLowerCase();
    const allowedExt = new Set(["png", "jpg", "jpeg", "webp"]);
    if (!fileExt || !allowedExt.has(fileExt)) {
      toast({
        title: "ফাইল টাইপ সাপোর্ট করে না",
        description: "PNG, JPG, JPEG, WEBP ফাইল আপলোড করুন",
        variant: "destructive",
      });
      return;
    }

    const filePath = `${user.id}/${Date.now()}.${fileExt}`;

    setIsUploading(true);
    try {
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, { upsert: true });
      
      if (uploadError) {
        toast({
          title: "আপলোড ব্যর্থ",
          description: "ছবি আপলোড করতে সমস্যা হয়েছে",
          variant: "destructive",
        });
        return;
      }
      
      const { data: urlData } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath);
      
      const { error: updateError } = await supabase
        .from("profiles")
        .upsert({
          user_id: user.id,
          avatar_url: urlData.publicUrl,
          updated_at: new Date().toISOString(),
        }, { onConflict: "user_id" });
      
      if (updateError) {
        toast({
          title: "সমস্যা হয়েছে",
          description: "প্রোফাইল আপডেট করতে সমস্যা হয়েছে",
          variant: "destructive",
        });
        return;
      }
      
      toast({
        title: "সফল!",
        description: "প্রোফাইল ছবি আপডেট হয়েছে",
      });
      
      fetchProfile();
    } catch (error) {
      console.error("Error:", error);
      toast({
        title: "সমস্যা হয়েছে",
        description: "কিছু সমস্যা হয়েছে",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddStatus = async () => {
    if (!user || !newStatus.trim()) return;
    
    setIsAddingStatus(true);
    try {
      const { error } = await supabase
        .from("user_statuses")
        .insert({
          user_id: user.id,
          content: newStatus.trim(),
        });
      
      if (error) {
        toast({
          title: "সমস্যা হয়েছে",
          description: "স্ট্যাটাস সেভ করতে সমস্যা হয়েছে",
          variant: "destructive",
        });
        return;
      }
      
      toast({
        title: "সফল!",
        description: "স্ট্যাটাস সেভ হয়েছে",
      });
      
      setNewStatus("");
      fetchStatuses();
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setIsAddingStatus(false);
    }
  };

const handleDeleteStatus = async (statusId: string) => {
    try {
      const { error } = await supabase
        .from("user_statuses")
        .delete()
        .eq("id", statusId);
      
      if (error) {
        toast({
          title: "সমস্যা হয়েছে",
          description: "স্ট্যাটাস ডিলিট করতে সমস্যা হয়েছে",
          variant: "destructive",
        });
        return;
      }
      
      toast({
        title: "ডিলিট হয়েছে",
        description: "স্ট্যাটাস ডিলিট করা হয়েছে",
      });
      
      fetchStatuses();
    } catch (error) {
      console.error("Error:", error);
    }
  };

  const handleDeleteImage = async (imageId: string) => {
    try {
      const { error } = await supabase
        .from("image_generations")
        .delete()
        .eq("id", imageId);
      
      if (error) {
        toast({
          title: "সমস্যা হয়েছে",
          description: "ইমেজ ডিলিট করতে সমস্যা হয়েছে",
          variant: "destructive",
        });
        return;
      }
      
      toast({
        title: "ডিলিট হয়েছে",
        description: "ইমেজ ডিলিট করা হয়েছে",
      });
      
      fetchGeneratedImages();
    } catch (error) {
      console.error("Error:", error);
    }
  };

  const handleDownloadImage = async (imageUrl: string, platform: string | null) => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `bio-image-${platform || "download"}-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "ডাউনলোড শুরু হয়েছে!",
        description: "ইমেজ ডাউনলোড হচ্ছে",
      });
    } catch (error) {
      console.error("Error downloading:", error);
      toast({
        title: "ডাউনলোড সমস্যা",
        description: "ইমেজ ডাউনলোড করতে সমস্যা হয়েছে",
        variant: "destructive",
      });
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <>
      <Helmet prioritizeSeoTags>
        <title>ড্যাশবোর্ড - Bio Caption Bangla</title>
        <meta name="description" content="আপনার Bio Caption Bangla ড্যাশবোর্ড" />
        <meta name="robots" content="noindex, nofollow" />
        <link rel="canonical" href="https://biocaptionbangla.com/dashboard" />
      </Helmet>

      <Navbar />

      <main className="min-h-screen bg-background pt-20 pb-12">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <Tabs defaultValue="profile" className="space-y-6">
              <div className="flex items-center justify-between">
<TabsList className="grid grid-cols-3 w-fit">
                  <TabsTrigger value="profile" className="flex items-center gap-2">
                    <User className="w-4 h-4" />
                    প্রোফাইল
                  </TabsTrigger>
                  <TabsTrigger value="statuses" className="flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    স্ট্যাটাস
                  </TabsTrigger>
                  <TabsTrigger value="images" className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4" />
                    ইমেজ
                  </TabsTrigger>
                </TabsList>
                
                <Button variant="outline" onClick={handleSignOut}>
                  <LogOut className="w-4 h-4 mr-2" />
                  লগআউট
                </Button>
              </div>

              {/* Profile Tab */}
              <TabsContent value="profile">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>আমার প্রোফাইল</CardTitle>
                      {!isEditing && (
                        <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                          <Edit2 className="w-4 h-4 mr-2" />
                          এডিট করুন
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    {isLoadingProfile ? (
                      <div className="flex justify-center py-8">
                        <Loader2 className="w-6 h-6 animate-spin text-primary" />
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {/* Avatar Section */}
                        <div className="flex items-center gap-6">
                          <div className="relative">
                            <Avatar className="w-24 h-24">
                              <AvatarImage src={profile?.avatar_url || ""} />
                              <AvatarFallback className="text-2xl bg-primary/10 text-primary">
                                {profile?.display_name?.[0] || user?.email?.[0]?.toUpperCase() || "U"}
                              </AvatarFallback>
                            </Avatar>
                            <label className="absolute bottom-0 right-0 p-1.5 bg-primary text-primary-foreground rounded-full cursor-pointer hover:bg-primary/90 transition-colors">
                              {isUploading ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Camera className="w-4 h-4" />
                              )}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleAvatarUpload}
                                disabled={isUploading}
                              />
                            </label>
                          </div>
                          <div>
                            <h3 className="text-xl font-semibold">
                              {profile?.display_name || "নাম সেট করুন"}
                            </h3>
                            <p className="text-muted-foreground">{user?.email}</p>
                          </div>
                        </div>

                        {isEditing ? (
                          <div className="space-y-4">
                            <div>
                              <Label htmlFor="display_name">নাম</Label>
                              <Input
                                id="display_name"
                                value={editForm.display_name}
                                onChange={(e) => setEditForm({ ...editForm, display_name: e.target.value })}
                                placeholder="আপনার নাম"
                                className="mt-1.5"
                              />
                            </div>
                            <div>
                              <Label htmlFor="bio">বায়ো</Label>
                              <Textarea
                                id="bio"
                                value={editForm.bio}
                                onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                                placeholder="আপনার সম্পর্কে কিছু লিখুন"
                                className="mt-1.5"
                                rows={3}
                              />
                            </div>
                            <div>
                              <Label htmlFor="location">লোকেশন</Label>
                              <div className="relative mt-1.5">
                                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <Input
                                  id="location"
                                  value={editForm.location}
                                  onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                                  placeholder="আপনার শহর"
                                  className="pl-10"
                                />
                              </div>
                            </div>
                            <div>
                              <Label htmlFor="website">ওয়েবসাইট</Label>
                              <div className="relative mt-1.5">
                                <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <Input
                                  id="website"
                                  value={editForm.website}
                                  onChange={(e) => setEditForm({ ...editForm, website: e.target.value })}
                                  placeholder="https://example.com"
                                  className="pl-10"
                                />
                              </div>
                            </div>
                            <div className="flex gap-3 pt-2">
                              <Button onClick={handleSaveProfile} disabled={isSaving}>
                                {isSaving ? (
                                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                ) : (
                                  <Save className="w-4 h-4 mr-2" />
                                )}
                                সেভ করুন
                              </Button>
                              <Button variant="outline" onClick={() => setIsEditing(false)}>
                                বাতিল
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-4">
                            {profile?.bio && (
                              <div>
                                <h4 className="text-sm font-medium text-muted-foreground mb-1">বায়ো</h4>
                                <p className="text-foreground">{profile.bio}</p>
                              </div>
                            )}
                            {profile?.location && (
                              <div className="flex items-center gap-2 text-muted-foreground">
                                <MapPin className="w-4 h-4" />
                                <span>{profile.location}</span>
                              </div>
                            )}
                            {profile?.website && (
                              <div className="flex items-center gap-2">
                                <Globe className="w-4 h-4 text-muted-foreground" />
                                <a
                                  href={profile.website}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-primary hover:underline"
                                >
                                  {profile.website}
                                </a>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Statuses Tab */}
              <TabsContent value="statuses">
                <Card>
                  <CardHeader>
                    <CardTitle>আমার স্ট্যাটাস সংগ্রহ</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {/* Add New Status */}
                    <div className="mb-6 p-4 rounded-lg border border-border bg-secondary/30">
                      <h4 className="font-medium mb-3">নতুন স্ট্যাটাস লিখুন</h4>
                      <Textarea
                        value={newStatus}
                        onChange={(e) => setNewStatus(e.target.value)}
                        placeholder="আপনার স্ট্যাটাস লিখুন..."
                        rows={3}
                        className="mb-3"
                      />
                      <Button
                        onClick={handleAddStatus}
                        disabled={isAddingStatus || !newStatus.trim()}
                      >
                        {isAddingStatus ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <Plus className="w-4 h-4 mr-2" />
                        )}
                        সেভ করুন
                      </Button>
                    </div>

                    {/* Status List */}
                    {isLoadingStatuses ? (
                      <div className="flex justify-center py-8">
                        <Loader2 className="w-6 h-6 animate-spin text-primary" />
                      </div>
                    ) : statuses.length === 0 ? (
                      <div className="text-center py-12 text-muted-foreground">
                        <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                        <p>এখনো কোনো স্ট্যাটাস সেভ করা হয়নি</p>
                        <p className="text-sm mt-1">উপরে নতুন স্ট্যাটাস লিখুন বা বায়ো জেনারেটর থেকে সেভ করুন</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {statuses.map((status) => (
                          <div
                            key={status.id}
                            className="p-4 rounded-lg border border-border bg-card hover:shadow-sm transition-shadow"
                          >
                            <div className="flex justify-between items-start gap-4">
                              <p className="text-foreground whitespace-pre-wrap flex-1">
                                {status.content}
                              </p>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="shrink-0 text-muted-foreground hover:text-destructive"
                                onClick={() => handleDeleteStatus(status.id)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                            <div className="flex items-center gap-3 mt-3 text-sm text-muted-foreground">
                              {status.platform && (
                                <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs">
                                  {status.platform}
                                </span>
                              )}
                              <span>
                                {new Date(status.created_at).toLocaleDateString("bn-BD", {
                                  day: "numeric",
                                  month: "long",
                                  year: "numeric",
                                })}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Images Tab */}
              <TabsContent value="images">
                <Card>
                  <CardHeader>
                    <CardTitle>আমার তৈরি ইমেজ</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {isLoadingImages ? (
                      <div className="flex justify-center py-8">
                        <Loader2 className="w-6 h-6 animate-spin text-primary" />
                      </div>
                    ) : generatedImages.length === 0 ? (
                      <div className="text-center py-12 text-muted-foreground">
                        <ImageIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
                        <p>এখনো কোনো ইমেজ সেভ করা হয়নি</p>
                        <p className="text-sm mt-1">বায়ো তৈরি করে ইমেজ জেনারেট করুন</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {generatedImages.map((image) => (
<div
                            key={image.id}
                            className="group relative rounded-lg border border-border bg-card overflow-hidden cursor-pointer"
                            onClick={() => setSelectedImage(image)}
                          >
                            <div className="aspect-square overflow-hidden">
                              <img
                                src={image.image_url || ""}
                                alt={image.bio_text}
                                className="w-full h-full object-cover transition-transform group-hover:scale-105"
                              />
                              {/* Zoom icon indicator */}
                              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                <div className="bg-black/50 rounded-full p-3">
                                  <ZoomIn className="w-6 h-6 text-white" />
                                </div>
                              </div>
                            </div>
{/* Overlay with actions */}
                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-3">
                              <div className="flex justify-end gap-2">
                                <Button
                                  variant="secondary"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDownloadImage(image.image_url || "", image.platform);
                                  }}
                                >
                                  <Download className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteImage(image.id);
                                  }}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                              <div className="text-white text-sm">
                                <p className="line-clamp-2 mb-1">{image.bio_text}</p>
                                <div className="flex items-center gap-2 text-xs text-white/70">
                                  {image.platform && (
                                    <span className="px-2 py-0.5 rounded-full bg-white/20 text-white text-xs">
                                      {image.platform}
                                    </span>
                                  )}
                                  <span>
                                    {new Date(image.created_at).toLocaleDateString("bn-BD", {
                                      day: "numeric",
                                      month: "short",
                                    })}
                                  </span>
                                </div>
                              </div>
                            </div>
{/* Mobile actions (always visible) */}
                            <div className="sm:hidden absolute top-2 right-2 flex gap-1">
                              <Button
                                variant="secondary"
                                size="icon"
                                className="h-7 w-7"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDownloadImage(image.image_url || "", image.platform);
                                }}
                              >
                                <Download className="w-3 h-3" />
                              </Button>
                              <Button
                                variant="destructive"
                                size="icon"
                                className="h-7 w-7"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteImage(image.id);
                                }}
                              >
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </main>

      {/* Lightbox Modal */}
      <Dialog open={!!selectedImage} onOpenChange={() => setSelectedImage(null)}>
        <DialogContent className="max-w-4xl w-full p-0 bg-black/95 border-none overflow-hidden">
          <div className="relative">
            {/* Close Button */}
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-4 right-4 z-10 text-white hover:bg-white/20 h-10 w-10"
              onClick={() => setSelectedImage(null)}
            >
              <X className="w-6 h-6" />
            </Button>
            
            {/* Image */}
            {selectedImage && (
              <div className="flex flex-col">
                <div className="relative max-h-[80vh] overflow-auto">
                  <img
                    src={selectedImage.image_url || ""}
                    alt={selectedImage.bio_text}
                    className="w-full h-auto"
                  />
                </div>
                
                {/* Info and Actions */}
                <div className="p-4 bg-black/80 border-t border-white/10">
                  <p className="text-white/90 text-sm mb-3 line-clamp-3">
                    {selectedImage.bio_text}
                  </p>
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2 text-white/60 text-sm">
                      {selectedImage.platform && (
                        <span className="px-2 py-0.5 rounded-full bg-white/20 text-white text-xs">
                          {selectedImage.platform}
                        </span>
                      )}
                      <span>
                        {new Date(selectedImage.created_at).toLocaleDateString("bn-BD", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleDownloadImage(selectedImage.image_url || "", selectedImage.platform)}
                      >
                        <Download className="w-4 h-4 mr-2" />
                        ডাউনলোড
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => {
                          handleDeleteImage(selectedImage.id);
                          setSelectedImage(null);
                        }}
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        ডিলিট
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Footer />
    </>
  );
};

export default UserDashboard;

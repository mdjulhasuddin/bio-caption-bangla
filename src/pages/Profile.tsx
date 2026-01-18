import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { MapPin, Globe, Calendar, Loader2, UserX } from "lucide-react";

interface Profile {
  id: string;
  user_id: string;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  website: string | null;
  location: string | null;
  created_at: string;
}

const Profile = () => {
  const { userId } = useParams<{ userId: string }>();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (userId) {
      fetchProfile();
    }
  }, [userId]);

  const fetchProfile = async () => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", userId)
        .single();

      if (error || !data) {
        setNotFound(true);
        return;
      }

      setProfile(data);
    } catch (error) {
      console.error("Error:", error);
      setNotFound(true);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <>
        <Navbar />
        <main className="min-h-screen bg-background pt-20 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </main>
        <Footer />
      </>
    );
  }

  if (notFound || !profile) {
    return (
      <>
        <Helmet>
          <title>প্রোফাইল পাওয়া যায়নি - Bio Caption Bangla</title>
        </Helmet>
        <Navbar />
        <main className="min-h-screen bg-background pt-20 flex items-center justify-center">
          <div className="text-center">
            <UserX className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <h1 className="text-2xl font-bold mb-2">প্রোফাইল পাওয়া যায়নি</h1>
            <p className="text-muted-foreground">এই ইউজার খুঁজে পাওয়া যায়নি</p>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Helmet prioritizeSeoTags>
        <title>{profile.display_name || "প্রোফাইল"} - Bio Caption Bangla</title>
        <meta name="description" content={profile.bio || `${profile.display_name || "ইউজার"} এর প্রোফাইল`} />
        <link rel="canonical" href={`https://biocaptionbangla.com/profile/${userId}`} />

        <meta property="og:type" content="profile" />
        <meta property="og:url" content={`https://biocaptionbangla.com/profile/${userId}`} />
        <meta property="og:title" content={`${profile.display_name || "প্রোফাইল"} - Bio Caption Bangla`} />
        <meta property="og:description" content={profile.bio || `${profile.display_name || "ইউজার"} এর প্রোফাইল`} />
        <meta property="og:image" content="https://biocaptionbangla.com/og-image.png" />
        <meta property="og:locale" content="bn_BD" />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`${profile.display_name || "প্রোফাইল"} - Bio Caption Bangla`} />
        <meta name="twitter:description" content={profile.bio || "Bio Caption Bangla প্রোফাইল"} />
        <meta name="twitter:image" content="https://biocaptionbangla.com/og-image.png" />
      </Helmet>

      <Navbar />

      <main className="min-h-screen bg-background pt-20 pb-12">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-2xl mx-auto">
            <Card>
              <CardContent className="pt-8">
                <div className="text-center">
                  <Avatar className="w-32 h-32 mx-auto mb-4">
                    <AvatarImage src={profile.avatar_url || ""} />
                    <AvatarFallback className="text-4xl bg-primary/10 text-primary">
                      {profile.display_name?.[0] || "U"}
                    </AvatarFallback>
                  </Avatar>
                  
                  <h1 className="text-2xl font-bold mb-2">
                    {profile.display_name || "নাম সেট করা হয়নি"}
                  </h1>
                  
                  {profile.bio && (
                    <p className="text-muted-foreground max-w-md mx-auto mb-6">
                      {profile.bio}
                    </p>
                  )}
                  
                  <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-muted-foreground">
                    {profile.location && (
                      <div className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        <span>{profile.location}</span>
                      </div>
                    )}
                    
                    {profile.website && (
                      <a
                        href={profile.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-primary hover:underline"
                      >
                        <Globe className="w-4 h-4" />
                        <span>ওয়েবসাইট</span>
                      </a>
                    )}
                    
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      <span>
                        যোগদান: {new Date(profile.created_at).toLocaleDateString("bn-BD", {
                          month: "long",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
};

export default Profile;

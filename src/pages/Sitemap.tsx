import { useEffect } from "react";

const Sitemap = () => {
  useEffect(() => {
    // Redirect to the edge function sitemap
    window.location.href = "https://gdgughttpsetlqplqmnn.supabase.co/functions/v1/sitemap?siteUrl=https://biocaptionbangla.com";
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <p className="text-muted-foreground">সাইটম্যাপে রিডাইরেক্ট হচ্ছে...</p>
    </div>
  );
};

export default Sitemap;

import { Helmet } from "react-helmet-async";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import BioGenerator from "@/components/BioGenerator";
import BlogPreview from "@/components/BlogPreview";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <>
      <Helmet>
        <title>Bio Caption Bangla | সোশ্যাল মিডিয়া বায়ো জেনারেটর</title>
        <meta name="description" content="Facebook, Instagram, TikTok, YouTube সহ ১৬টি প্ল্যাটফর্মের জন্য বাংলায় আকর্ষণীয় বায়ো ও ক্যাপশন তৈরি করুন। AI-পাওয়ার্ড ফ্রি টুল।" />
        <meta name="keywords" content="Bio Caption Bangla, বাংলা বায়ো, Facebook bio Bangla, Instagram bio Bangla, সোশ্যাল মিডিয়া বায়ো" />
        <link rel="canonical" href="https://biocaptionbangla.com/" />
        
        {/* Open Graph */}
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://biocaptionbangla.com/" />
        <meta property="og:title" content="Bio Caption Bangla | সোশ্যাল মিডিয়া বায়ো জেনারেটর" />
        <meta property="og:description" content="Facebook, Instagram, TikTok, YouTube সহ ১৬টি প্ল্যাটফর্মের জন্য বাংলায় আকর্ষণীয় বায়ো ও ক্যাপশন তৈরি করুন।" />
        <meta property="og:image" content="https://biocaptionbangla.com/og-image.png" />
        <meta property="og:locale" content="bn_BD" />
        
        {/* Twitter Card */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:url" content="https://biocaptionbangla.com/" />
        <meta name="twitter:title" content="Bio Caption Bangla | সোশ্যাল মিডিয়া বায়ো জেনারেটর" />
        <meta name="twitter:description" content="Facebook, Instagram, TikTok সহ ১৬টি প্ল্যাটফর্মের জন্য বাংলায় বায়ো তৈরি করুন।" />
        <meta name="twitter:image" content="https://biocaptionbangla.com/og-image.png" />
      </Helmet>
      
      <div className="min-h-screen bg-background">
        <Navbar />
        <main>
          <HeroSection />
          <BioGenerator />
          <BlogPreview />
        </main>
        <Footer />
      </div>
    </>
  );
};

export default Index;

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
        <meta 
          name="description" 
          content="Facebook, Instagram, TikTok, YouTube সহ ১৬টি প্ল্যাটফর্মের জন্য বাংলায় আকর্ষণীয় বায়ো ও ক্যাপশন তৈরি করুন। AI-পাওয়ার্ড ফ্রি টুল।" 
        />
        <meta name="keywords" content="Bio Caption Bangla, বাংলা বায়ো, Facebook bio Bangla, Instagram bio Bangla, সোশ্যাল মিডিয়া বায়ো" />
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

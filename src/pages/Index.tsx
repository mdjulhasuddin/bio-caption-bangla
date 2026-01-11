import { Helmet } from "react-helmet-async";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import BioGenerator from "@/components/BioGenerator";
import BlogPreview from "@/components/BlogPreview";
import Footer from "@/components/Footer";

const Index = () => {
  // JSON-LD Structured Data for Organization & WebSite
  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Bio Caption Bangla",
    url: "https://biocaptionbangla.com",
    logo: "https://biocaptionbangla.com/favicon.ico",
    description:
      "Facebook, Instagram, TikTok, WhatsApp সহ ১৬+ প্ল্যাটফর্মের জন্য বাংলায় বায়ো ও ক্যাপশন তৈরি করুন। ১০০% ফ্রি AI টুল, রেজিস্ট্রেশন নেই।",
    sameAs: [],
  };

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Bio Caption Bangla",
    url: "https://biocaptionbangla.com",
    description: "AI-পাওয়ার্ড বাংলা বায়ো ও ক্যাপশন জেনারেটর",
    inLanguage: "bn-BD",
    potentialAction: {
      "@type": "SearchAction",
      target: "https://biocaptionbangla.com/blog?search={search_term_string}",
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <>
      <Helmet prioritizeSeoTags>
        {/* JSON-LD Structured Data */}
        <script type="application/ld+json">{JSON.stringify(organizationJsonLd)}</script>
        <script type="application/ld+json">{JSON.stringify(websiteJsonLd)}</script>

        <title>Bio Caption Bangla - বাংলায় বায়ো ও ক্যাপশন তৈরি করুন</title>
        <meta
          name="description"
          content="Facebook, Instagram, TikTok, WhatsApp সহ ১৬+ প্ল্যাটফর্মের জন্য বাংলায় বায়ো ও ক্যাপশন তৈরি করুন। ১০০% ফ্রি AI টুল, রেজিস্ট্রেশন নেই।"
        />
        <meta
          name="keywords"
          content="Bio Caption Bangla, বাংলা বাযো, Facebook bio Bangla, Instagram bio Bangla, TikTok bio বাংলা, YouTube bio, সোশ্যাল মিডিয়া বায়ো, বায়ো জেনারেটর, ক্যাপশন জেনারেটর, বাংলা ক্যাপশন, স্ট্যাটাস বাংলা, AI bio generator, free bio"
        />
        <link rel="canonical" href="https://biocaptionbangla.com/" />

        {/* Open Graph */}
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://biocaptionbangla.com/" />
        <meta property="og:title" content="Bio Caption Bangla - বাংলায় বায়ো ও ক্যাপশন তৈরি করুন" />
        <meta
          property="og:description"
          content="Facebook, Instagram, TikTok, WhatsApp সহ ১৬+ প্ল্যাটফর্মের জন্য বাংলায় বায়ো ও ক্যাপশন তৈরি করুন। ১০০% ফ্রি AI টুল, রেজিস্ট্রেশন নেই।"
        />
        <meta property="og:image" content="https://biocaptionbangla.com/og-image.png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:locale" content="bn_BD" />
        <meta property="og:site_name" content="Bio Caption Bangla" />

        {/* Twitter Card */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:url" content="https://biocaptionbangla.com/" />
        <meta name="twitter:title" content="Bio Caption Bangla - বাংলায় বায়ো ও ক্যাপশন তৈরি করুন" />
        <meta
          name="twitter:description"
          content="Facebook, Instagram, TikTok সহ ১৬টি প্ল্যাটফর্মের জন্য বাংলায় বায়ো তৈরি করুন।"
        />
        <meta name="twitter:image" content="https://biocaptionbangla.com/og-image.png" />
        <meta name="twitter:site" content="@BioCaptionBangla" />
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

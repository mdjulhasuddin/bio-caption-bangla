import { Helmet } from "react-helmet-async";
import { lazy, Suspense } from "react";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import DeferredRender from "@/components/DeferredRender";

const BioGenerator = lazy(() => import("@/components/BioGenerator"));
const BlogPreview = lazy(() => import("@/components/BlogPreview"));
const Footer = lazy(() => import("@/components/Footer"));

/* =========================
   FAQ Schema (Homepage)
========================= */
const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Bio Caption Bangla কি ফ্রি?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "হ্যাঁ, Bio Caption Bangla সম্পূর্ণ ফ্রি। আপনি বিনামূল্যে সব ফিচার ব্যবহার করতে পারবেন।",
      },
    },
    {
      "@type": "Question",
      name: "কোন কোন প্ল্যাটফর্মের জন্য বায়ো তৈরি করা যায়?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Facebook, Instagram, TikTok, YouTube, Twitter, LinkedIn, WhatsApp, Telegram সহ ১৬টিরও বেশি প্ল্যাটফর্মের জন্য বায়ো তৈরি করা যায়।",
      },
    },
    {
      "@type": "Question",
      name: "রেজিস্ট্রেশন লাগবে কি?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "না, বায়ো তৈরি করতে কোনো রেজিস্ট্রেশন বা লগইনের প্রয়োজন নেই।",
      },
    },
  ],
};

/* =========================
   Breadcrumb Schema
========================= */
const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "হোম",
      item: "https://biocaptionbangla.com/",
    },
  ],
};

/* =========================
   Review / Rating Schema
========================= */
const reviewSchema = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Bio Caption Bangla",
  applicationCategory: "UtilitiesApplication",
  operatingSystem: "Web",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "BDT",
  },
  aggregateRating: {
    "@type": "AggregateRating",
    ratingValue: "4.8",
    ratingCount: "2847",
    bestRating: "5",
    worstRating: "1",
  },
};

const Index = () => {
  return (
    <>
      <Helmet prioritizeSeoTags>
        {/* SEO Enhancements */}
        <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(reviewSchema)}</script>

        <title>Bio Caption Bangla - বাংলায় বায়ো ও ক্যাপশন তৈরি করুন</title>
        <meta
          name="description"
          content="Facebook, Instagram, TikTok, WhatsApp সহ ১৬+ প্ল্যাটফর্মের জন্য বাংলায় বায়ো ও ক্যাপশন তৈরি করুন। ১০০% ফ্রি AI টুল, রেজিস্ট্রেশন নেই।"
        />
        <link rel="canonical" href="https://biocaptionbangla.com/" />

        {/* Open Graph */}
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://biocaptionbangla.com/" />
        <meta property="og:title" content="Bio Caption Bangla - বাংলায় বায়ো ও ক্যাপশন তৈরি করুন" />
        <meta
          property="og:description"
          content="Facebook, Instagram, TikTok, WhatsApp সহ ১৬+ প্ল্যাটফর্মের জন্য বাংলায় বায়ো ও ক্যাপশন তৈরি করুন।"
        />
        <meta property="og:image" content="https://biocaptionbangla.com/og-image.png" />
        <meta property="og:locale" content="bn_BD" />

        {/* Twitter Card */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Bio Caption Bangla - বাংলায় বায়ো ও ক্যাপশন তৈরি করুন" />
        <meta name="twitter:description" content="বাংলায় ফ্রি AI বায়ো ও ক্যাপশন জেনারেটর" />
        <meta name="twitter:image" content="https://biocaptionbangla.com/og-image.png" />
      </Helmet>

      <div className="min-h-screen bg-background">
        <Navbar />
        <main>
          <HeroSection />

          {/* Keep anchor in DOM for instant scroll-to-generator */}
          <div id="generator" />

          {/* Lazy render heavy sections near viewport to improve LCP/INP */}
          <DeferredRender
            strategy="intersect"
            rootMargin="900px"
            fallback={<div className="container mx-auto px-4 py-12" />}
          >
            <Suspense fallback={<div className="container mx-auto px-4 py-12" />}>
              <BioGenerator />
            </Suspense>
          </DeferredRender>

          <DeferredRender
            strategy="intersect"
            rootMargin="900px"
            fallback={<div className="container mx-auto px-4 py-12" />}
          >
            <Suspense fallback={<div className="container mx-auto px-4 py-12" />}>
              <BlogPreview />
            </Suspense>
          </DeferredRender>
        </main>

        <DeferredRender strategy="idle" fallback={null}>
          <Suspense fallback={null}>
            <Footer />
          </Suspense>
        </DeferredRender>
      </div>
    </>
  );
};

export default Index;

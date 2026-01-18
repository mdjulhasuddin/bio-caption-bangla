import { Helmet } from "react-helmet-async";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Shield, Lock, Eye, Database, Cookie, UserCheck, Bell, FileText, Mail } from "lucide-react";

const PrivacyPolicy = () => {
  const lastUpdated = "২৬ ডিসেম্বর, ২০২৫";
  
  return (
    <>
      <Helmet prioritizeSeoTags>
        <title>গোপনীয়তা নীতি | Bio Caption Bangla</title>
        <meta 
          name="description" 
          content="Bio Caption Bangla-এর গোপনীয়তা নীতি। আমরা কীভাবে আপনার তথ্য সংগ্রহ, ব্যবহার এবং সুরক্ষিত রাখি তা জানুন। আপনার গোপনীয়তা আমাদের কাছে অত্যন্ত গুরুত্বপূর্ণ।" 
        />
        <meta name="keywords" content="গোপনীয়তা নীতি, Privacy Policy, Bio Caption Bangla, ডেটা সুরক্ষা" />
        <link rel="canonical" href="https://biocaptionbangla.com/privacy-policy" />
        
        {/* Open Graph */}
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://biocaptionbangla.com/privacy-policy" />
        <meta property="og:title" content="গোপনীয়তা নীতি | Bio Caption Bangla" />
        <meta property="og:description" content="Bio Caption Bangla-এর গোপনীয়তা নীতি। আপনার তথ্য কীভাবে সুরক্ষিত রাখি তা জানুন।" />
        <meta property="og:image" content="https://biocaptionbangla.com/og-image.png" />
        <meta property="og:locale" content="bn_BD" />
        
        {/* Twitter Card */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="গোপনীয়তা নীতি | Bio Caption Bangla" />
        <meta name="twitter:description" content="Bio Caption Bangla-এর গোপনীয়তা নীতি।" />
        <meta name="twitter:image" content="https://biocaptionbangla.com/og-image.png" />
      </Helmet>
      
      <div className="min-h-screen bg-background">
        <Navbar />
        
        <main className="pt-24 pb-16">
          {/* Hero Section */}
          <section className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-accent/10" />
            <div className="absolute top-0 right-0 w-96 h-96 bg-primary/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
            
            <div className="container mx-auto px-4 py-16 relative z-10">
              <div className="text-center max-w-3xl mx-auto">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
                  <Shield className="w-4 h-4 text-primary" />
                  <span className="text-sm font-medium text-primary font-bengali">আপনার গোপনীয়তা আমাদের অগ্রাধিকার</span>
                </div>
                <h1 className="text-4xl md:text-5xl font-bold mb-6 font-bengali">
                  <span className="bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
                    গোপনীয়তা নীতি
                  </span>
                </h1>
                <p className="text-lg text-muted-foreground font-bengali leading-relaxed">
                  সর্বশেষ আপডেট: {lastUpdated}
                </p>
              </div>
            </div>
          </section>

          {/* Content Section */}
          <section className="container mx-auto px-4 py-12">
            <div className="max-w-4xl mx-auto">
              {/* Introduction */}
              <div className="p-8 rounded-2xl bg-card border border-border mb-8">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shrink-0">
                    <FileText className="w-6 h-6 text-primary-foreground" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold mb-3 font-bengali text-foreground">ভূমিকা</h2>
                    <p className="text-muted-foreground font-bengali leading-relaxed">
                      Bio Caption Bangla (biocaptionbangla.com) আপনার গোপনীয়তাকে সম্মান করে এবং আপনার ব্যক্তিগত তথ্য সুরক্ষিত রাখতে প্রতিশ্রুতিবদ্ধ।
                      এই গোপনীয়তা নীতিতে আমরা ব্যাখ্যা করছি যে, আমাদের ওয়েবসাইট ব্যবহার করার সময় আমরা কীভাবে আপনার তথ্য সংগ্রহ, ব্যবহার এবং সুরক্ষিত করি।
                    </p>
                  </div>
                </div>
              </div>

              {/* Information Collection */}
              <div className="p-8 rounded-2xl bg-card border border-border mb-8">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shrink-0">
                    <Database className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold mb-3 font-bengali text-foreground">তথ্য সংগ্রহ</h2>
                  </div>
                </div>
                <div className="pl-16 space-y-4">
                  <p className="text-muted-foreground font-bengali leading-relaxed">
                    আমরা নিম্নলিখিত ধরনের তথ্য সংগ্রহ করতে পারি:
                  </p>
                  <ul className="space-y-3 text-muted-foreground font-bengali">
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-primary mt-2 shrink-0" />
                      <span><strong className="text-foreground">ব্যক্তিগত তথ্য:</strong> যোগাযোগ ফর্মের মাধ্যমে প্রদত্ত নাম ও ইমেইল ঠিকানা</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-primary mt-2 shrink-0" />
                      <span><strong className="text-foreground">ব্যবহার সম্পর্কিত তথ্য:</strong> আপনি কীভাবে আমাদের ওয়েবসাইট ব্যবহার করেন সে সম্পর্কে তথ্য</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-primary mt-2 shrink-0" />
                      <span><strong className="text-foreground">প্রযুক্তিগত তথ্য:</strong> IP ঠিকানা, ব্রাউজার ধরন, ডিভাইস তথ্য</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-primary mt-2 shrink-0" />
                      <span><strong className="text-foreground">বায়ো জেনারেশন ডেটা:</strong> আপনি যে বায়ো তৈরি করেন তার বিষয়বস্তু (সাময়িকভাবে সংরক্ষিত)</span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Information Usage */}
              <div className="p-8 rounded-2xl bg-card border border-border mb-8">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center shrink-0">
                    <Eye className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold mb-3 font-bengali text-foreground">তথ্যের ব্যবহার</h2>
                  </div>
                </div>
                <div className="pl-16 space-y-4">
                  <p className="text-muted-foreground font-bengali leading-relaxed">
                    সংগৃহীত তথ্য নিম্নলিখিত উদ্দেশ্যে ব্যবহার করা হয়:
                  </p>
                  <ul className="space-y-3 text-muted-foreground font-bengali">
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-green-500 mt-2 shrink-0" />
                      <span>আমাদের সেবা প্রদান এবং উন্নত করা</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-green-500 mt-2 shrink-0" />
                      <span>আপনার অনুরোধ এবং প্রশ্নের উত্তর দেওয়া</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-green-500 mt-2 shrink-0" />
                      <span>ওয়েবসাইটের কার্যকারিতা বিশ্লেষণ করা</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-green-500 mt-2 shrink-0" />
                      <span>আপনাকে গুরুত্বপূর্ণ আপডেট জানানো</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-green-500 mt-2 shrink-0" />
                      <span>প্রযোজ্য আইন ও বিধি মেনে চলা</span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Cookies */}
              <div className="p-8 rounded-2xl bg-card border border-border mb-8">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center shrink-0">
                    <Cookie className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold mb-3 font-bengali text-foreground">কুকিজ নীতি</h2>
                  </div>
                </div>
                <div className="pl-16 space-y-4">
                  <p className="text-muted-foreground font-bengali leading-relaxed">
                    আমাদের ওয়েবসাইট কুকিজ ব্যবহার করে। কুকিজ হলো ছোট টেক্সট ফাইল যা আপনার ডিভাইসে সংরক্ষিত হয়। আমরা কুকিজ ব্যবহার করি:
                  </p>
                  <ul className="space-y-3 text-muted-foreground font-bengali">
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-orange-500 mt-2 shrink-0" />
                      <span>আপনার পছন্দ এবং সেটিংস মনে রাখতে</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-orange-500 mt-2 shrink-0" />
                      <span>ওয়েবসাইটের ব্যবহার বিশ্লেষণ করতে</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-orange-500 mt-2 shrink-0" />
                      <span>বিজ্ঞাপন প্রদর্শন ও ব্যক্তিগতকরণের জন্য (Google AdSense)</span>
                    </li>
                  </ul>
                  <p className="text-muted-foreground font-bengali leading-relaxed">
                    আপনি আপনার ব্রাউজার সেটিংস থেকে কুকিজ নিয়ন্ত্রণ বা মুছে ফেলতে পারেন।
                  </p>
                </div>
              </div>

              {/* Third Party Services */}
              <div className="p-8 rounded-2xl bg-card border border-border mb-8">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center shrink-0">
                    <UserCheck className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold mb-3 font-bengali text-foreground">তৃতীয় পক্ষের সেবা</h2>
                  </div>
                </div>
                <div className="pl-16 space-y-4">
                  <p className="text-muted-foreground font-bengali leading-relaxed">
                    আমরা নিম্নলিখিত তৃতীয় পক্ষের সেবা ব্যবহার করি:
                  </p>
                  <ul className="space-y-3 text-muted-foreground font-bengali">
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-purple-500 mt-2 shrink-0" />
                      <span><strong className="text-foreground">Google AdSense:</strong> বিজ্ঞাপন প্রদর্শনের জন্য</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-purple-500 mt-2 shrink-0" />
                      <span><strong className="text-foreground">Google Analytics:</strong> ওয়েবসাইট ব্যবহার বিশ্লেষণের জন্য</span>
                    </li>
                  </ul>
                  <p className="text-muted-foreground font-bengali leading-relaxed">
                    এই সেবাগুলোর নিজস্ব গোপনীয়তা নীতি রয়েছে। আমরা সুপারিশ করি যে আপনি তাদের নীতিগুলো পর্যালোচনা করুন।
                  </p>
                </div>
              </div>

              {/* Data Security */}
              <div className="p-8 rounded-2xl bg-card border border-border mb-8">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center shrink-0">
                    <Lock className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold mb-3 font-bengali text-foreground">তথ্য সুরক্ষা</h2>
                  </div>
                </div>
                <div className="pl-16 space-y-4">
                  <p className="text-muted-foreground font-bengali leading-relaxed">
                    আমরা আপনার তথ্য সুরক্ষিত রাখতে যথাযথ প্রযুক্তিগত এবং সাংগঠনিক ব্যবস্থা গ্রহণ করি:
                  </p>
                  <ul className="space-y-3 text-muted-foreground font-bengali">
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-red-500 mt-2 shrink-0" />
                      <span>SSL এনক্রিপশন ব্যবহার করা</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-red-500 mt-2 shrink-0" />
                      <span>নিয়মিত নিরাপত্তা মূল্যায়ন করা</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-red-500 mt-2 shrink-0" />
                      <span>তথ্য অ্যাক্সেস সীমিত করা</span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* User Rights */}
              <div className="p-8 rounded-2xl bg-card border border-border mb-8">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-teal-500 to-teal-600 flex items-center justify-center shrink-0">
                    <Bell className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold mb-3 font-bengali text-foreground">আপনার অধিকার</h2>
                  </div>
                </div>
                <div className="pl-16 space-y-4">
                  <p className="text-muted-foreground font-bengali leading-relaxed">
                    আপনার ব্যক্তিগত তথ্য সম্পর্কে আপনার নিম্নলিখিত অধিকার রয়েছে:
                  </p>
                  <ul className="space-y-3 text-muted-foreground font-bengali">
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-teal-500 mt-2 shrink-0" />
                      <span>আপনার তথ্য দেখার অধিকার</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-teal-500 mt-2 shrink-0" />
                      <span>ভুল তথ্য সংশোধনের অধিকার</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-teal-500 mt-2 shrink-0" />
                      <span>তথ্য মুছে ফেলার অনুরোধ করার অধিকার</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-teal-500 mt-2 shrink-0" />
                      <span>তথ্য প্রক্রিয়াকরণে আপত্তি জানানোর অধিকার</span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Contact */}
              <div className="p-8 rounded-2xl bg-gradient-to-br from-primary/10 to-accent/10 border border-primary/20">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shrink-0">
                    <Mail className="w-6 h-6 text-primary-foreground" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold mb-3 font-bengali text-foreground">যোগাযোগ</h2>
                    <p className="text-muted-foreground font-bengali leading-relaxed mb-4">
                      এই গোপনীয়তা নীতি সম্পর্কে কোনো প্রশ্ন থাকলে আমাদের সাথে যোগাযোগ করুন:
                    </p>
                    <div className="space-y-2">
                      <p className="font-bengali">
                        <span className="text-muted-foreground">ইমেইল: </span>
                        <a href="mailto:contact@biocaptionbangla.com" className="text-primary hover:text-primary/80 transition-colors">
                          contact@biocaptionbangla.com
                        </a>
                      </p>
                      <p className="font-bengali">
                        <span className="text-muted-foreground">ওয়েবসাইট: </span>
                        <a href="https://biocaptionbangla.com" className="text-primary hover:text-primary/80 transition-colors">
                          biocaptionbangla.com
                        </a>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>
        
        <Footer />
      </div>
    </>
  );
};

export default PrivacyPolicy;

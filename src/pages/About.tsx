import { Helmet } from "react-helmet-async";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Sparkles, Users, Target, Heart } from "lucide-react";

const About = () => {
  return (
    <>
      <Helmet>
        <title>আমাদের সম্পর্কে | Bio Caption Bangla</title>
        <meta name="description" content="Bio Caption Bangla হলো বাংলাদেশের প্রথম AI-পাওয়ার্ড সোশ্যাল মিডিয়া বায়ো জেনারেটর। আমাদের লক্ষ্য ও মিশন জানুন।" />
        <meta name="keywords" content="Bio Caption Bangla সম্পর্কে, আমাদের গল্প, বাংলা বায়ো জেনারেটর" />
        <link rel="canonical" href="https://biocaptionbangla.com/about" />
        
        {/* Open Graph */}
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://biocaptionbangla.com/about" />
        <meta property="og:title" content="আমাদের সম্পর্কে | Bio Caption Bangla" />
        <meta property="og:description" content="Bio Caption Bangla হলো বাংলাদেশের প্রথম AI-পাওয়ার্ড সোশ্যাল মিডিয়া বায়ো জেনারেটর।" />
        <meta property="og:image" content="https://biocaptionbangla.com/og-image.png" />
        <meta property="og:locale" content="bn_BD" />
        
        {/* Twitter Card */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="আমাদের সম্পর্কে | Bio Caption Bangla" />
        <meta name="twitter:description" content="Bio Caption Bangla এর লক্ষ্য ও মিশন জানুন।" />
        <meta name="twitter:image" content="https://biocaptionbangla.com/og-image.png" />
      </Helmet>
      
      <div className="min-h-screen bg-background">
        <Navbar />
        
        <main className="pt-24 pb-16">
          <div className="container mx-auto px-4">
            {/* Hero */}
            <div className="text-center mb-16">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
                <Sparkles className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium text-primary">আমাদের গল্প</span>
              </div>
              <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-6 font-bengali">
                Bio Caption Bangla
              </h1>
              <p className="text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed">
                বাংলাদেশের প্রথম AI-পাওয়ার্ড সোশ্যাল মিডিয়া বায়ো জেনারেটর। 
                আমরা বিশ্বাস করি প্রতিটি মানুষের একটি অনন্য গল্প আছে, এবং সেই গল্পটি সুন্দরভাবে প্রকাশ করার অধিকার সবার আছে।
              </p>
            </div>

            {/* Values */}
            <div className="grid md:grid-cols-3 gap-8 mb-16">
              <div className="bg-card rounded-2xl border border-border p-8 text-center shadow-card hover:shadow-soft transition-all">
                <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center mx-auto mb-6">
                  <Target className="w-8 h-8 text-primary-foreground" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-3 font-bengali">আমাদের লক্ষ্য</h3>
                <p className="text-muted-foreground">
                  বাংলা ভাষায় সোশ্যাল মিডিয়া কন্টেন্ট তৈরিকে সহজ ও আনন্দদায়ক করা
                </p>
              </div>

              <div className="bg-card rounded-2xl border border-border p-8 text-center shadow-card hover:shadow-soft transition-all">
                <div className="w-16 h-16 rounded-2xl gradient-accent flex items-center justify-center mx-auto mb-6">
                  <Users className="w-8 h-8 text-accent-foreground" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-3 font-bengali">আমাদের কমিউনিটি</h3>
                <p className="text-muted-foreground">
                  হাজারো বাংলা ভাষাভাষী ব্যবহারকারী প্রতিদিন আমাদের প্ল্যাটফর্ম ব্যবহার করছেন
                </p>
              </div>

              <div className="bg-card rounded-2xl border border-border p-8 text-center shadow-card hover:shadow-soft transition-all">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-6">
                  <Heart className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-3 font-bengali">আমাদের প্রতিশ্রুতি</h3>
                <p className="text-muted-foreground">
                  সবসময় ফ্রি, সবসময় বাংলায়, সবসময় আপনার পাশে
                </p>
              </div>
            </div>

            {/* Story */}
            <div className="max-w-4xl mx-auto">
              <div className="bg-card rounded-2xl border border-border p-8 md:p-12 shadow-card">
                <h2 className="text-2xl font-bold text-foreground mb-6 font-bengali">আমাদের যাত্রা</h2>
                <div className="prose prose-lg text-muted-foreground">
                  <p className="mb-4">
                    Bio Caption Bangla শুরু হয়েছিল একটি সাধারণ সমস্যা সমাধানের জন্য - বাংলায় সোশ্যাল মিডিয়া বায়ো লেখা।
                    অনেকেই ইংরেজিতে বায়ো লেখেন কারণ বাংলায় সুন্দর বায়ো লেখা কঠিন মনে হয়।
                  </p>
                  <p className="mb-4">
                    আমরা AI টেকনোলজি ব্যবহার করে এই সমস্যার সমাধান করেছি। এখন যে কেউ মাত্র কয়েক সেকেন্ডে 
                    তাদের পছন্দের প্ল্যাটফর্মের জন্য সুন্দর বাংলা বায়ো তৈরি করতে পারেন।
                  </p>
                  <p>
                    আমাদের লক্ষ্য হলো বাংলা ভাষাকে ডিজিটাল প্ল্যাটফর্মে আরও শক্তিশালী করা। 
                    আপনার সাপোর্ট আমাদের অনুপ্রেরণা।
                  </p>
                </div>
              </div>
            </div>
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
};

export default About;

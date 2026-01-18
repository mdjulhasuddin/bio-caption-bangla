import { Helmet } from "react-helmet-async";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { AlertTriangle, FileWarning, Scale, ExternalLink, Shield, Info, Lightbulb, Mail } from "lucide-react";

const Disclaimer = () => {
  const lastUpdated = "২৬ ডিসেম্বর, ২০২৫";
  
  return (
    <>
      <Helmet prioritizeSeoTags>
        <title>দাবিত্যাগ | Bio Caption Bangla</title>
        <meta 
          name="description" 
          content="Bio Caption Bangla-এর দাবিত্যাগ (Disclaimer)। আমাদের ওয়েবসাইট ব্যবহারের শর্তাবলী এবং সীমাবদ্ধতা সম্পর্কে জানুন। এই পৃষ্ঠাটি আইনি তথ্য প্রদান করে।" 
        />
        <meta name="keywords" content="দাবিত্যাগ, Disclaimer, Bio Caption Bangla, শর্তাবলী, আইনি তথ্য" />
        <link rel="canonical" href="https://biocaptionbangla.com/disclaimer" />
        
        {/* Open Graph */}
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://biocaptionbangla.com/disclaimer" />
        <meta property="og:title" content="দাবিত্যাগ | Bio Caption Bangla" />
        <meta property="og:description" content="Bio Caption Bangla-এর দাবিত্যাগ ও ব্যবহারের শর্তাবলী জানুন।" />
        <meta property="og:image" content="https://biocaptionbangla.com/og-image.png" />
        <meta property="og:locale" content="bn_BD" />
        
        {/* Twitter Card */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="দাবিত্যাগ | Bio Caption Bangla" />
        <meta name="twitter:description" content="Bio Caption Bangla-এর দাবিত্যাগ।" />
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
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/10 border border-amber-500/20 mb-6">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  <span className="text-sm font-medium text-amber-600 dark:text-amber-400 font-bengali">গুরুত্বপূর্ণ তথ্য</span>
                </div>
                <h1 className="text-4xl md:text-5xl font-bold mb-6 font-bengali">
                  <span className="bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
                    দাবিত্যাগ (Disclaimer)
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
              {/* General Disclaimer */}
              <div className="p-8 rounded-2xl bg-card border border-border mb-8">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center shrink-0">
                    <FileWarning className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold mb-3 font-bengali text-foreground">সাধারণ দাবিত্যাগ</h2>
                  </div>
                </div>
                <div className="pl-16 space-y-4 text-muted-foreground font-bengali leading-relaxed">
                  <p>
                    Bio Caption Bangla (biocaptionbangla.com) ওয়েবসাইটে প্রদত্ত সকল তথ্য, বায়ো এবং ক্যাপশন কেবলমাত্র সাধারণ তথ্যমূলক উদ্দেশ্যে প্রদান করা হয়।
                    আমরা এই ওয়েবসাইটে প্রকাশিত তথ্যের সম্পূর্ণতা, সঠিকতা, নির্ভরযোগ্যতা, উপযুক্ততা বা উপলব্ধতা সম্পর্কে কোনো প্রকার প্রতিনিধিত্ব বা ওয়ারেন্টি প্রদান করি না।
                  </p>
                  <p>
                    এই ওয়েবসাইটে প্রদত্ত যেকোনো তথ্যের উপর আপনার নির্ভরতা সম্পূর্ণভাবে আপনার নিজের ঝুঁকিতে। কোনো ক্ষেত্রেই আমরা এই ওয়েবসাইট ব্যবহারের ফলে উদ্ভূত 
                    কোনো ক্ষতি বা হানির জন্য দায়ী থাকব না।
                  </p>
                </div>
              </div>

              {/* AI Generated Content */}
              <div className="p-8 rounded-2xl bg-card border border-border mb-8">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shrink-0">
                    <Lightbulb className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold mb-3 font-bengali text-foreground">AI-জেনারেটেড কন্টেন্ট</h2>
                  </div>
                </div>
                <div className="pl-16 space-y-4 text-muted-foreground font-bengali leading-relaxed">
                  <p>
                    এই ওয়েবসাইটে প্রদত্ত বায়ো এবং ক্যাপশন AI (কৃত্রিম বুদ্ধিমত্তা) প্রযুক্তি ব্যবহার করে স্বয়ংক্রিয়ভাবে তৈরি করা হয়। AI-জেনারেটেড কন্টেন্ট সম্পর্কে জানা উচিত:
                  </p>
                  <ul className="space-y-3">
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-blue-500 mt-2 shrink-0" />
                      <span>AI-জেনারেটেড বায়ো কখনো কখনো অপ্রাসঙ্গিক বা ভুল তথ্য থাকতে পারে</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-blue-500 mt-2 shrink-0" />
                      <span>ব্যবহারের আগে সর্বদা কন্টেন্ট পর্যালোচনা এবং সম্পাদনা করার সুপারিশ করা হয়</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-blue-500 mt-2 shrink-0" />
                      <span>জেনারেটেড কন্টেন্টের দায়িত্ব ব্যবহারকারীর উপর বর্তায়</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-blue-500 mt-2 shrink-0" />
                      <span>আমরা AI-জেনারেটেড কন্টেন্টের কোনো অনিচ্ছাকৃত ফলাফলের জন্য দায়ী নই</span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* No Professional Advice */}
              <div className="p-8 rounded-2xl bg-card border border-border mb-8">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center shrink-0">
                    <Info className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold mb-3 font-bengali text-foreground">পেশাদার পরামর্শ নয়</h2>
                  </div>
                </div>
                <div className="pl-16 space-y-4 text-muted-foreground font-bengali leading-relaxed">
                  <p>
                    এই ওয়েবসাইটে প্রদত্ত কোনো তথ্য পেশাদার পরামর্শ হিসেবে বিবেচনা করা উচিত নয়। এতে অন্তর্ভুক্ত:
                  </p>
                  <ul className="space-y-3">
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-green-500 mt-2 shrink-0" />
                      <span>মার্কেটিং বা ব্র্যান্ডিং পরামর্শ</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-green-500 mt-2 shrink-0" />
                      <span>সোশ্যাল মিডিয়া কৌশল পরামর্শ</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-green-500 mt-2 shrink-0" />
                      <span>ব্যবসায়িক বা আইনি পরামর্শ</span>
                    </li>
                  </ul>
                  <p>
                    পেশাদার সিদ্ধান্ত নেওয়ার আগে সংশ্লিষ্ট বিশেষজ্ঞের সাথে পরামর্শ করার সুপারিশ করা হয়।
                  </p>
                </div>
              </div>

              {/* External Links */}
              <div className="p-8 rounded-2xl bg-card border border-border mb-8">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center shrink-0">
                    <ExternalLink className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold mb-3 font-bengali text-foreground">বাহ্যিক লিংক</h2>
                  </div>
                </div>
                <div className="pl-16 space-y-4 text-muted-foreground font-bengali leading-relaxed">
                  <p>
                    এই ওয়েবসাইটে অন্যান্য ওয়েবসাইটের লিংক থাকতে পারে যা আমাদের নিয়ন্ত্রণে নেই। আমরা এই বাহ্যিক সাইটগুলোর বিষয়বস্তু বা গোপনীয়তা অনুশীলনের জন্য দায়ী নই।
                  </p>
                  <p>
                    বাহ্যিক লিংক অন্তর্ভুক্ত করা সেই সাইটগুলোর অনুমোদন বোঝায় না। আমরা সুপারিশ করি যে আপনি যেকোনো বাহ্যিক সাইট পরিদর্শন করার আগে তাদের শর্তাবলী এবং গোপনীয়তা নীতি পড়ুন।
                  </p>
                </div>
              </div>

              {/* Copyright & Intellectual Property */}
              <div className="p-8 rounded-2xl bg-card border border-border mb-8">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center shrink-0">
                    <Shield className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold mb-3 font-bengali text-foreground">কপিরাইট ও মেধা স্বত্ব</h2>
                  </div>
                </div>
                <div className="pl-16 space-y-4 text-muted-foreground font-bengali leading-relaxed">
                  <p>
                    এই ওয়েবসাইটের সকল বিষয়বস্তু, ডিজাইন, লোগো এবং গ্রাফিক্স Bio Caption Bangla-এর সম্পত্তি এবং কপিরাইট দ্বারা সুরক্ষিত। 
                    অনুমতি ছাড়া এই বিষয়বস্তুর পুনরুত্পাদন, বিতরণ বা পরিবর্তন নিষিদ্ধ।
                  </p>
                  <p>
                    তবে, AI দ্বারা জেনারেটেড বায়ো এবং ক্যাপশন ব্যবহারকারীরা তাদের ব্যক্তিগত সোশ্যাল মিডিয়া প্রোফাইলে ব্যবহার করতে পারবেন।
                  </p>
                </div>
              </div>

              {/* Limitation of Liability */}
              <div className="p-8 rounded-2xl bg-card border border-border mb-8">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center shrink-0">
                    <Scale className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold mb-3 font-bengali text-foreground">দায় সীমাবদ্ধতা</h2>
                  </div>
                </div>
                <div className="pl-16 space-y-4 text-muted-foreground font-bengali leading-relaxed">
                  <p>
                    প্রযোজ্য আইন দ্বারা অনুমোদিত সর্বোচ্চ পরিমাণে, Bio Caption Bangla এবং এর মালিক, পরিচালক, কর্মচারী বা এজেন্টরা নিম্নলিখিতের জন্য দায়ী থাকবে না:
                  </p>
                  <ul className="space-y-3">
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-orange-500 mt-2 shrink-0" />
                      <span>এই ওয়েবসাইট ব্যবহার থেকে উদ্ভূত কোনো প্রত্যক্ষ, পরোক্ষ, আকস্মিক বা পরিণামগত ক্ষতি</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-orange-500 mt-2 shrink-0" />
                      <span>ওয়েবসাইটে প্রদত্ত তথ্যের উপর নির্ভর করার ফলে সৃষ্ট কোনো ক্ষতি</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-orange-500 mt-2 shrink-0" />
                      <span>AI-জেনারেটেড কন্টেন্ট ব্যবহারের ফলে সৃষ্ট কোনো সমস্যা</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-orange-500 mt-2 shrink-0" />
                      <span>ওয়েবসাইটের অস্থায়ী অনুপলব্ধতা বা প্রযুক্তিগত সমস্যা</span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Changes to Disclaimer */}
              <div className="p-8 rounded-2xl bg-card border border-border mb-8">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-teal-500 to-teal-600 flex items-center justify-center shrink-0">
                    <FileWarning className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold mb-3 font-bengali text-foreground">দাবিত্যাগে পরিবর্তন</h2>
                  </div>
                </div>
                <div className="pl-16 space-y-4 text-muted-foreground font-bengali leading-relaxed">
                  <p>
                    আমরা যেকোনো সময় এই দাবিত্যাগ আপডেট বা পরিবর্তন করার অধিকার সংরক্ষণ করি। পরিবর্তনগুলো এই পৃষ্ঠায় প্রকাশের সাথে সাথে কার্যকর হবে। 
                    নিয়মিত এই পৃষ্ঠাটি পরিদর্শন করে আপডেট সম্পর্কে অবগত থাকার সুপারিশ করা হয়।
                  </p>
                  <p>
                    এই দাবিত্যাগ প্রকাশের পরে আমাদের ওয়েবসাইট ব্যবহার অব্যাহত রাখলে, আপনি পরিবর্তিত শর্তাবলী মেনে নিয়েছেন বলে ধরে নেওয়া হবে।
                  </p>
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
                      এই দাবিত্যাগ সম্পর্কে কোনো প্রশ্ন থাকলে আমাদের সাথে যোগাযোগ করুন:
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

export default Disclaimer;

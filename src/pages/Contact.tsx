import { Helmet } from "react-helmet-async";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Mail, MapPin, Send, Clock, MessageSquare, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

const Contact = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: ""
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      const { data, error } = await supabase.functions.invoke('send-contact-email', {
        body: {
          name: formData.name.trim(),
          email: formData.email.trim(),
          subject: formData.subject.trim(),
          message: formData.message.trim()
        }
      });

      if (error) {
        console.error("Error sending contact email:", error);
        toast.error("বার্তা পাঠাতে সমস্যা হয়েছে। আবার চেষ্টা করুন।");
        return;
      }

      toast.success("আপনার বার্তা সফলভাবে পাঠানো হয়েছে!");
      setFormData({ name: "", email: "", subject: "", message: "" });
    } catch (error) {
      console.error("Error:", error);
      toast.error("বার্তা পাঠাতে সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>যোগাযোগ করুন | Bio Caption Bangla</title>
        <meta name="description" content="Bio Caption Bangla টিমের সাথে যোগাযোগ করুন। আমাদের ইমেইল: contact@biocaptionbangla.com। আপনার প্রশ্ন, মতামত বা পরামর্শ জানাতে আমাদের সাথে যোগাযোগ করুন।" />
        <meta name="keywords" content="যোগাযোগ, Contact Bio Caption Bangla, ইমেইল, সাপোর্ট" />
        <link rel="canonical" href="https://biocaptionbangla.com/contact" />
        
        {/* Open Graph */}
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://biocaptionbangla.com/contact" />
        <meta property="og:title" content="যোগাযোগ করুন | Bio Caption Bangla" />
        <meta property="og:description" content="Bio Caption Bangla টিমের সাথে যোগাযোগ করুন। আপনার প্রশ্ন বা মতামত জানান।" />
        <meta property="og:image" content="https://biocaptionbangla.com/og-image.png" />
        <meta property="og:locale" content="bn_BD" />
        
        {/* Twitter Card */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="যোগাযোগ করুন | Bio Caption Bangla" />
        <meta name="twitter:description" content="Bio Caption Bangla টিমের সাথে যোগাযোগ করুন।" />
        <meta name="twitter:image" content="https://biocaptionbangla.com/og-image.png" />
      </Helmet>
      
      <div className="min-h-screen bg-background">
        <Navbar />
        
        <main className="pt-24 pb-16">
          {/* Hero Section */}
          <section className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-accent/10" />
            <div className="absolute top-0 right-0 w-96 h-96 bg-primary/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
            <div className="absolute bottom-0 left-0 w-72 h-72 bg-accent/20 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />
            
            <div className="container mx-auto px-4 py-16 relative z-10">
              <div className="text-center max-w-3xl mx-auto">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
                  <MessageSquare className="w-4 h-4 text-primary" />
                  <span className="text-sm font-medium text-primary font-bengali">আমাদের সাথে কথা বলুন</span>
                </div>
                <h1 className="text-4xl md:text-5xl font-bold mb-6 font-bengali">
                  <span className="bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
                    যোগাযোগ করুন
                  </span>
                </h1>
                <p className="text-lg text-muted-foreground font-bengali leading-relaxed">
                  আপনার যেকোনো প্রশ্ন, মতামত বা পরামর্শের জন্য আমাদের সাথে যোগাযোগ করতে দ্বিধা করবেন না। 
                  আমরা সবসময় আপনাদের সাহায্য করতে প্রস্তুত।
                </p>
              </div>
            </div>
          </section>

          {/* Contact Info & Form Section */}
          <section className="container mx-auto px-4 py-12">
            <div className="grid lg:grid-cols-5 gap-8 max-w-6xl mx-auto">
              {/* Contact Info Cards */}
              <div className="lg:col-span-2 space-y-6">
                {/* Email Card */}
                <div className="group p-6 rounded-2xl bg-card border border-border hover:border-primary/30 transition-all duration-300 hover:shadow-lg hover:shadow-primary/5">
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                      <Mail className="w-7 h-7 text-primary-foreground" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold text-lg mb-2 font-bengali text-foreground">ইমেইল</h3>
                      <p className="text-muted-foreground text-sm mb-3 font-bengali">
                        ২৪ ঘণ্টার মধ্যে উত্তর পাবেন
                      </p>
                      <a 
                        href="mailto:contact@biocaptionbangla.com" 
                        className="text-primary hover:text-primary/80 font-medium transition-colors break-all"
                      >
                        contact@biocaptionbangla.com
                      </a>
                    </div>
                  </div>
                </div>

                {/* Website Card */}
                <div className="group p-6 rounded-2xl bg-card border border-border hover:border-accent/30 transition-all duration-300 hover:shadow-lg hover:shadow-accent/5">
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-accent to-accent/70 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                      <Globe className="w-7 h-7 text-accent-foreground" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold text-lg mb-2 font-bengali text-foreground">ওয়েবসাইট</h3>
                      <p className="text-muted-foreground text-sm mb-3 font-bengali">
                        আমাদের অফিসিয়াল ওয়েবসাইট
                      </p>
                      <a 
                        href="https://biocaptionbangla.com" 
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-accent hover:text-accent/80 font-medium transition-colors"
                      >
                        biocaptionbangla.com
                      </a>
                    </div>
                  </div>
                </div>

                {/* Response Time Card */}
                <div className="group p-6 rounded-2xl bg-card border border-border hover:border-green-500/30 transition-all duration-300 hover:shadow-lg hover:shadow-green-500/5">
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                      <Clock className="w-7 h-7 text-white" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold text-lg mb-2 font-bengali text-foreground">সাড়া দেওয়ার সময়</h3>
                      <p className="text-muted-foreground text-sm mb-3 font-bengali">
                        আমরা দ্রুত সাড়া দেওয়ার চেষ্টা করি
                      </p>
                      <span className="text-green-600 dark:text-green-400 font-medium font-bengali">
                        সাধারণত ২৪ ঘণ্টার মধ্যে
                      </span>
                    </div>
                  </div>
                </div>

                {/* Location Card */}
                <div className="group p-6 rounded-2xl bg-card border border-border hover:border-orange-500/30 transition-all duration-300 hover:shadow-lg hover:shadow-orange-500/5">
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                      <MapPin className="w-7 h-7 text-white" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold text-lg mb-2 font-bengali text-foreground">অবস্থান</h3>
                      <p className="text-muted-foreground text-sm mb-3 font-bengali">
                        আমাদের অফিসের ঠিকানা
                      </p>
                      <span className="text-orange-600 dark:text-orange-400 font-medium font-bengali">
                        ঢাকা, বাংলাদেশ 🇧🇩
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Contact Form */}
              <div className="lg:col-span-3">
                <div className="p-8 rounded-2xl bg-card border border-border shadow-xl">
                  <h2 className="text-2xl font-bold mb-2 font-bengali text-foreground">বার্তা পাঠান</h2>
                  <p className="text-muted-foreground mb-8 font-bengali">
                    নিচের ফর্মটি পূরণ করে আমাদের কাছে আপনার বার্তা পাঠান
                  </p>
                  
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium font-bengali text-foreground">
                          আপনার নাম <span className="text-destructive">*</span>
                        </label>
                        <Input 
                          type="text"
                          placeholder="আপনার নাম লিখুন"
                          value={formData.name}
                          onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                          required
                          className="font-bengali"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium font-bengali text-foreground">
                          ইমেইল <span className="text-destructive">*</span>
                        </label>
                        <Input 
                          type="email"
                          placeholder="আপনার ইমেইল লিখুন"
                          value={formData.email}
                          onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                          required
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-sm font-medium font-bengali text-foreground">
                        বিষয় <span className="text-destructive">*</span>
                      </label>
                      <Input 
                        type="text"
                        placeholder="বার্তার বিষয় লিখুন"
                        value={formData.subject}
                        onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
                        required
                        className="font-bengali"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-sm font-medium font-bengali text-foreground">
                        বার্তা <span className="text-destructive">*</span>
                      </label>
                      <Textarea 
                        placeholder="আপনার বার্তা লিখুন..."
                        value={formData.message}
                        onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
                        required
                        rows={6}
                        className="font-bengali resize-none"
                      />
                    </div>
                    
                    <Button 
                      type="submit" 
                      size="lg" 
                      className="w-full gap-2 font-bengali"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <>
                          <div className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                          পাঠানো হচ্ছে...
                        </>
                      ) : (
                        <>
                          <Send className="w-5 h-5" />
                          বার্তা পাঠান
                        </>
                      )}
                    </Button>
                  </form>
                </div>
              </div>
            </div>
          </section>

          {/* FAQ Section */}
          <section className="container mx-auto px-4 py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-12">
                <h2 className="text-3xl font-bold mb-4 font-bengali text-foreground">সাধারণ প্রশ্নাবলী</h2>
                <p className="text-muted-foreground font-bengali">কিছু সাধারণ প্রশ্নের উত্তর এখানে পাবেন</p>
              </div>
              
              <div className="grid md:grid-cols-2 gap-6">
                {[
                  {
                    q: "বায়ো জেনারেটর কি ফ্রি?",
                    a: "হ্যাঁ, আমাদের বায়ো জেনারেটর সম্পূর্ণ বিনামূল্যে ব্যবহার করা যায়। কোনো রেজিস্ট্রেশন ছাড়াই আপনি বায়ো তৈরি করতে পারবেন।"
                  },
                  {
                    q: "কতগুলো প্ল্যাটফর্মের জন্য বায়ো তৈরি করা যায়?",
                    a: "আমাদের টুল দিয়ে ১৬+ সোশ্যাল মিডিয়া প্ল্যাটফর্মের জন্য বায়ো তৈরি করা যায়, যেমন Facebook, Instagram, TikTok, YouTube ইত্যাদি।"
                  },
                  {
                    q: "বায়ো তৈরিতে কতক্ষণ সময় লাগে?",
                    a: "আমাদের AI-পাওয়ার্ড টুল মাত্র কয়েক সেকেন্ডের মধ্যেই আপনার জন্য উপযুক্ত বায়ো তৈরি করে দেয়।"
                  },
                  {
                    q: "আমি কি তৈরি করা বায়ো এডিট করতে পারব?",
                    a: "অবশ্যই! আপনি তৈরি করা বায়ো কপি করে নিজের মতো করে এডিট বা কাস্টমাইজ করতে পারবেন।"
                  }
                ].map((faq, index) => (
                  <div key={index} className="p-6 rounded-2xl bg-card border border-border hover:border-primary/30 transition-all duration-300">
                    <h3 className="font-bold text-lg mb-3 font-bengali text-foreground">{faq.q}</h3>
                    <p className="text-muted-foreground font-bengali leading-relaxed">{faq.a}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </main>
        
        <Footer />
      </div>
    </>
  );
};

export default Contact;

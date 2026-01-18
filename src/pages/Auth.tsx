import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Helmet } from "react-helmet-async";
import { Mail, Lock, LogIn, UserPlus } from "lucide-react";
import { z } from "zod";

const authSchema = z.object({
  email: z.string().email("সঠিক ইমেইল দিন"),
  password: z.string().min(6, "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে"),
});

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (session?.user) {
          // Check if admin, redirect accordingly
          checkAdminAndRedirect(session.user.id);
        }
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        checkAdminAndRedirect(session.user.id);
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const checkAdminAndRedirect = async (userId: string) => {
    try {
      const { data } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .eq("role", "admin")
        .maybeSingle();
      
      if (data) {
        navigate("/admin");
      } else {
        navigate("/dashboard");
      }
    } catch {
      navigate("/dashboard");
    }
  };

  const validateForm = () => {
    try {
      authSchema.parse({ email, password });
      setErrors({});
      return true;
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors: { email?: string; password?: string } = {};
        error.errors.forEach((err) => {
          if (err.path[0] === "email") fieldErrors.email = err.message;
          if (err.path[0] === "password") fieldErrors.password = err.message;
        });
        setErrors(fieldErrors);
      }
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setLoading(true);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) {
          if (error.message.includes("Invalid login credentials")) {
            toast({
              title: "লগইন ব্যর্থ",
              description: "ইমেইল বা পাসওয়ার্ড ভুল হয়েছে",
              variant: "destructive",
            });
          } else {
            toast({
              title: "সমস্যা হয়েছে",
              description: error.message,
              variant: "destructive",
            });
          }
          return;
        }

        toast({
          title: "সফল!",
          description: "সফলভাবে লগইন হয়েছে",
        });
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/admin`,
          },
        });

        if (error) {
          if (error.message.includes("already registered")) {
            toast({
              title: "অ্যাকাউন্ট আছে",
              description: "এই ইমেইল দিয়ে আগে থেকেই অ্যাকাউন্ট আছে",
              variant: "destructive",
            });
          } else {
            toast({
              title: "সমস্যা হয়েছে",
              description: error.message,
              variant: "destructive",
            });
          }
          return;
        }

        toast({
          title: "সফল!",
          description: "অ্যাকাউন্ট তৈরি হয়েছে। লগইন করুন।",
        });
        setIsLogin(true);
      }
    } catch (error) {
      toast({
        title: "সমস্যা হয়েছে",
        description: "কিছু সমস্যা হয়েছে, আবার চেষ্টা করুন",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Helmet prioritizeSeoTags>
        <title>{isLogin ? "লগইন" : "সাইন আপ"} - Bio Caption Bangla</title>
        <meta name="description" content="Bio Caption Bangla তে লগইন করুন" />
        <meta name="robots" content="noindex, nofollow" />
        <link rel="canonical" href="https://biocaptionbangla.com/auth" />
      </Helmet>

      <Navbar />

      <main className="min-h-screen bg-background pt-20 flex items-center justify-center">
        <div className="w-full max-w-md px-4 py-12">
          <div className="bg-card rounded-2xl border border-border p-8 shadow-card">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold text-foreground font-bengali">
                {isLogin ? "লগইন করুন" : "অ্যাকাউন্ট তৈরি করুন"}
              </h1>
              <p className="text-muted-foreground mt-2">
                {isLogin ? "আপনার অ্যাকাউন্টে প্রবেশ করুন" : "নতুন অ্যাকাউন্ট তৈরি করুন"}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <Label htmlFor="email" className="text-foreground">ইমেইল</Label>
                <div className="relative mt-2">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-11"
                  />
                </div>
                {errors.email && (
                  <p className="text-destructive text-sm mt-1">{errors.email}</p>
                )}
              </div>

              <div>
                <Label htmlFor="password" className="text-foreground">পাসওয়ার্ড</Label>
                <div className="relative mt-2">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-11"
                  />
                </div>
                {errors.password && (
                  <p className="text-destructive text-sm mt-1">{errors.password}</p>
                )}
              </div>

              <Button
                type="submit"
                variant="hero"
                size="lg"
                className="w-full"
                disabled={loading}
              >
                {loading ? (
                  "লোড হচ্ছে..."
                ) : isLogin ? (
                  <>
                    <LogIn className="w-5 h-5" />
                    লগইন করুন
                  </>
                ) : (
                  <>
                    <UserPlus className="w-5 h-5" />
                    সাইন আপ করুন
                  </>
                )}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => setIsLogin(!isLogin)}
                className="text-primary hover:underline"
              >
                {isLogin ? "নতুন অ্যাকাউন্ট তৈরি করুন" : "আগে থেকেই অ্যাকাউন্ট আছে? লগইন করুন"}
              </button>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
};

export default Auth;

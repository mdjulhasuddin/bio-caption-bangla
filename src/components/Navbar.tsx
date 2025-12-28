import React, { useState, forwardRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Menu, X, Sparkles, LogIn, User } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import ThemeToggle from "./ThemeToggle";
import BookmarkNotificationBell from "./blog/BookmarkNotifications";
import { useSiteSettingsMap } from "@/hooks/useSiteSettings";

const Navbar = forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>((props, ref) => {
  const [isOpen, setIsOpen] = useState(false);
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const { settings } = useSiteSettingsMap();
  
  const siteName = settings.site_name || "Bio Caption Bangla";
  const siteLogo = settings.site_logo;
  const showLogo = settings.header_show_logo !== 'false';
  
  return (
    <nav ref={ref} className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-lg border-b border-border" {...props}>
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            {showLogo && siteLogo ? (
              <img src={siteLogo} alt={siteName} className="w-10 h-10 rounded-xl object-contain shadow-soft" />
            ) : (
              <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-soft group-hover:shadow-glow transition-smooth">
                <Sparkles className="w-5 h-5 text-primary-foreground" />
              </div>
            )}
            <span className="text-xl font-bold font-bengali relative">
              <span className="inline-block bg-gradient-to-r from-primary via-accent to-primary bg-[length:200%_auto] bg-clip-text text-transparent animate-shimmer">
                {siteName.split(' ').slice(0, -1).join(' ') || 'Bio Caption'}
              </span>
              {" "}
              <span className="inline-block text-primary animate-glow-pulse hover:scale-110 transition-transform cursor-default">
                {siteName.split(' ').pop() || 'বাংলা'}
              </span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-6">
            <Link to="/" className="text-foreground/80 hover:text-primary transition-smooth font-medium">
              হোম
            </Link>
            <Link to="/blog" className="text-foreground/80 hover:text-primary transition-smooth font-medium">
              ব্লগ পোস্ট
            </Link>
            <Link to="/image-generator" className="text-foreground/80 hover:text-primary transition-smooth font-medium">
              ইমেজ তৈরি
            </Link>
            <Link to="/statuses" className="text-foreground/80 hover:text-primary transition-smooth font-medium">
              জনপ্রিয় স্ট্যাটাস
            </Link>
            <Link to="/about" className="text-foreground/80 hover:text-primary transition-smooth font-medium">
              আমাদের সম্পর্কে
            </Link>
            <Link to="/contact" className="text-foreground/80 hover:text-primary transition-smooth font-medium">
              যোগাযোগ করুন
            </Link>
            <BookmarkNotificationBell />
            <ThemeToggle />
            {user ? (
              <>
                {isAdmin && (
                  <Button variant="outline" size="sm" onClick={() => navigate("/admin")}>
                    অ্যাডমিন
                  </Button>
                )}
                <Button variant="ghost" size="sm" onClick={() => navigate("/dashboard")}>
                  <User className="w-4 h-4" />
                  ড্যাশবোর্ড
                </Button>
              </>
            ) : (
              <Button variant="ghost" size="sm" onClick={() => navigate("/auth")}>
                <LogIn className="w-4 h-4" />
                লগইন
              </Button>
            )}
            <Button variant="hero" size="sm" onClick={() => navigate("/#platforms")}>
              বায়ো তৈরি করুন
            </Button>
          </div>

          {/* Mobile Menu Button */}
          <button className="md:hidden p-2 rounded-lg hover:bg-secondary transition-smooth" onClick={() => setIsOpen(!isOpen)}>
            {isOpen ? <X className="w-6 h-6 text-foreground" /> : <Menu className="w-6 h-6 text-foreground" />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {isOpen && (
          <div className="md:hidden py-4 border-t border-border animate-fade-up">
            <div className="flex flex-col gap-3">
              <Link to="/" className="px-4 py-2 rounded-lg text-foreground/80 hover:text-primary hover:bg-secondary transition-smooth font-medium" onClick={() => setIsOpen(false)}>
                হোম
              </Link>
              <Link to="/blog" className="px-4 py-2 rounded-lg text-foreground/80 hover:text-primary hover:bg-secondary transition-smooth font-medium" onClick={() => setIsOpen(false)}>
                ব্লগ পোস্ট
              </Link>
              <Link to="/image-generator" className="px-4 py-2 rounded-lg text-foreground/80 hover:text-primary hover:bg-secondary transition-smooth font-medium" onClick={() => setIsOpen(false)}>
                ইমেজ তৈরি
              </Link>
              <Link to="/statuses" className="px-4 py-2 rounded-lg text-foreground/80 hover:text-primary hover:bg-secondary transition-smooth font-medium" onClick={() => setIsOpen(false)}>
                জনপ্রিয় স্ট্যাটাস
              </Link>
              <Link to="/about" className="px-4 py-2 rounded-lg text-foreground/80 hover:text-primary hover:bg-secondary transition-smooth font-medium" onClick={() => setIsOpen(false)}>
                আমাদের সম্পর্কে
              </Link>
              <Link to="/contact" className="px-4 py-2 rounded-lg text-foreground/80 hover:text-primary hover:bg-secondary transition-smooth font-medium" onClick={() => setIsOpen(false)}>
                যোগাযোগ করুন
              </Link>
              <div className="flex items-center gap-2 mt-2">
                <ThemeToggle />
                {user ? (
                  <>
                    {isAdmin && (
                      <Button variant="outline" size="default" className="flex-1" onClick={() => { setIsOpen(false); navigate("/admin"); }}>
                        অ্যাডমিন
                      </Button>
                    )}
                    <Button variant="ghost" size="default" className="flex-1" onClick={() => { setIsOpen(false); navigate("/dashboard"); }}>
                      <User className="w-4 h-4" />
                      ড্যাশবোর্ড
                    </Button>
                  </>
                ) : (
                  <Button variant="ghost" size="default" className="flex-1" onClick={() => { setIsOpen(false); navigate("/auth"); }}>
                    <LogIn className="w-4 h-4" />
                    লগইন
                  </Button>
                )}
              </div>
              <Button variant="hero" size="default" className="mt-2" onClick={() => { setIsOpen(false); navigate("/#platforms"); }}>
                বায়ো তৈরি করুন
              </Button>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
});

Navbar.displayName = "Navbar";
export default Navbar;

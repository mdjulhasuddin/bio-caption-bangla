import { lazy, Suspense, memo } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { ThemeProvider } from "next-themes";
import ErrorBoundary from "./components/ErrorBoundary";
import ScrollToTop from "./components/ScrollToTop";
import BackToTop from "./components/BackToTop";
import PageLoader from "./components/PageLoader";

// Lazy load non-critical components
const PushAlertScript = lazy(() => import("./components/PushAlertScript"));
const AdSenseScript = lazy(() => 
  import("./components/GoogleAdSense").then(m => ({ default: m.AdSenseScript }))
);
const PerformanceMonitor = lazy(() => import("./components/PerformanceMonitor"));

// Lazy load all pages for code splitting
const Index = lazy(() => import("./pages/Index"));
const Blog = lazy(() => import("./pages/Blog"));
const BlogPost = lazy(() => import("./pages/BlogPost"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const Disclaimer = lazy(() => import("./pages/Disclaimer"));
import PlatformBioWrapper from "./components/PlatformBioWrapper";
const Auth = lazy(() => import("./pages/Auth"));
const Admin = lazy(() => import("./pages/Admin"));
const UserDashboard = lazy(() => import("./pages/UserDashboard"));
const Profile = lazy(() => import("./pages/Profile"));
const PublicStatuses = lazy(() => import("./pages/PublicStatuses"));
const NotFound = lazy(() => import("./pages/NotFound"));
const ImageGenerator = lazy(() => import("./pages/ImageGenerator"));
const Sitemap = lazy(() => import("./pages/Sitemap"));

// Optimized QueryClient with aggressive caching
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 10 * 60 * 1000, // 10 minutes
      gcTime: 30 * 60 * 1000, // 30 minutes (formerly cacheTime)
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      refetchOnMount: false,
    },
  },
});

// Memoized App component for better performance
const App = memo(() => (
  <ErrorBoundary>
    <HelmetProvider>
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider delayDuration={300}>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <ScrollToTop />
              <BackToTop />
              {/* Lazy load non-critical scripts */}
              <Suspense fallback={null}>
                <PushAlertScript />
                <AdSenseScript />
                <PerformanceMonitor />
              </Suspense>
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/bio/:platformId" element={<PlatformBioWrapper />} />
                  <Route path="/blog" element={<Blog />} />
                  <Route path="/blog/:slug" element={<BlogPost />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                  <Route path="/disclaimer" element={<Disclaimer />} />
                  <Route path="/auth" element={<Auth />} />
                  <Route path="/admin" element={<Admin />} />
                  <Route path="/dashboard" element={<UserDashboard />} />
                  <Route path="/profile/:userId" element={<Profile />} />
                  <Route path="/statuses" element={<PublicStatuses />} />
                  <Route path="/image-generator" element={<ImageGenerator />} />
                  <Route path="/sitemap.xml" element={<Sitemap />} />
                  {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </TooltipProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </HelmetProvider>
  </ErrorBoundary>
));

App.displayName = "App";
export default App;

import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Helmet } from "react-helmet-async";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <>
      <Helmet prioritizeSeoTags>
        <title>৪০৪ - পেজটি পাওয়া যায়নি | Bio Caption Bangla</title>
        <meta name="description" content="দুঃখিত! আপনি যে পেজটি খুঁজছেন সেটি পাওয়া যায়নি।" />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="flex min-h-screen items-center justify-center bg-muted">
        <div className="text-center">
          <h1 className="mb-4 text-4xl font-bold">৪০৪</h1>
          <p className="mb-4 text-xl text-muted-foreground font-bengali">দুঃখিত! পেজটি পাওয়া যায়নি</p>
          <a href="/" className="text-primary underline hover:text-primary/90 font-bengali">
            হোম পেজে ফিরে যান
          </a>
        </div>
      </div>
    </>
  );
};

export default NotFound;

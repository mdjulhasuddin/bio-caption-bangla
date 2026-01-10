import { useEffect } from 'react';
import { useSiteSettingsMap } from '@/hooks/useSiteSettings';

declare global {
  interface Window {
    adsbygoogle: any[];
  }
}

interface GoogleAdSenseProps {
  adSlot: string;
  adFormat?: 'auto' | 'fluid' | 'rectangle' | 'vertical' | 'horizontal';
  fullWidthResponsive?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

// AdSense Script Loader - loads the main AdSense script with Auto Ads support
export const AdSenseScript = () => {
  const { settings, isLoading } = useSiteSettingsMap();
  
  useEffect(() => {
    if (isLoading) return;
    
    const isEnabled = settings.adsense_enabled === 'true';
    const publisherId = settings.adsense_publisher_id;
    const autoAdsEnabled = settings.adsense_auto_ads === 'true';
    
    if (!isEnabled || !publisherId) return;
    
    // Check if script already exists
    const existingScript = document.querySelector(`script[src*="pagead2.googlesyndication.com"]`);
    if (existingScript) return;
    
    // Create and append AdSense script with Auto Ads support
    const script = document.createElement('script');
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${publisherId}`;
    script.async = true;
    script.crossOrigin = 'anonymous';
    
    // Enable Auto Ads if configured
    if (autoAdsEnabled) {
      script.setAttribute('data-overlays', 'bottom');
    }
    
    document.head.appendChild(script);
    
    // Initialize Auto Ads if enabled
    if (autoAdsEnabled) {
      const initScript = document.createElement('script');
      initScript.innerHTML = `
        (adsbygoogle = window.adsbygoogle || []).push({
          google_ad_client: "${publisherId}",
          enable_page_level_ads: true,
          overlays: {bottom: true}
        });
      `;
      document.head.appendChild(initScript);
    }
    
    return () => {
      // Cleanup is not typically done for AdSense
    };
  }, [settings, isLoading]);
  
  return null;
};

// Individual Ad Unit Component
const GoogleAdSense = ({ 
  adSlot, 
  adFormat = 'auto', 
  fullWidthResponsive = true,
  className = '',
  style = {}
}: GoogleAdSenseProps) => {
  const { settings, isLoading } = useSiteSettingsMap();
  
  useEffect(() => {
    if (isLoading) return;
    
    const isEnabled = settings.adsense_enabled === 'true';
    const publisherId = settings.adsense_publisher_id;
    
    if (!isEnabled || !publisherId || !adSlot) return;
    
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (err) {
      console.error('AdSense error:', err);
    }
  }, [settings, isLoading, adSlot]);
  
  const isEnabled = settings.adsense_enabled === 'true';
  const publisherId = settings.adsense_publisher_id;
  
  if (isLoading || !isEnabled || !publisherId || !adSlot) {
    return null;
  }
  
  return (
    <div className={`adsense-container ${className}`} style={style}>
      <ins
        className="adsbygoogle"
        style={{ display: 'block', ...style }}
        data-ad-client={publisherId}
        data-ad-slot={adSlot}
        data-ad-format={adFormat}
        data-full-width-responsive={fullWidthResponsive.toString()}
      />
    </div>
  );
};

// Pre-configured Ad Components for different positions
export const HeaderAd = ({ className = '' }: { className?: string }) => {
  const { settings } = useSiteSettingsMap();
  const adSlot = settings.adsense_ad_slot_header;
  
  if (!adSlot) return null;
  
  return (
    <GoogleAdSense 
      adSlot={adSlot} 
      adFormat="horizontal" 
      className={`header-ad ${className}`}
      style={{ minHeight: '90px' }}
    />
  );
};

export const SidebarAd = ({ className = '' }: { className?: string }) => {
  const { settings } = useSiteSettingsMap();
  const adSlot = settings.adsense_ad_slot_sidebar;
  
  if (!adSlot) return null;
  
  return (
    <GoogleAdSense 
      adSlot={adSlot} 
      adFormat="vertical" 
      className={`sidebar-ad ${className}`}
      style={{ minHeight: '250px' }}
    />
  );
};

export const InContentAd = ({ className = '' }: { className?: string }) => {
  const { settings } = useSiteSettingsMap();
  const adSlot = settings.adsense_ad_slot_content;
  
  if (!adSlot) return null;
  
  return (
    <GoogleAdSense 
      adSlot={adSlot} 
      adFormat="fluid" 
      className={`in-content-ad my-6 ${className}`}
      style={{ minHeight: '250px' }}
    />
  );
};

export const FooterAd = ({ className = '' }: { className?: string }) => {
  const { settings } = useSiteSettingsMap();
  const adSlot = settings.adsense_ad_slot_footer;
  
  if (!adSlot) return null;
  
  return (
    <GoogleAdSense 
      adSlot={adSlot} 
      adFormat="horizontal" 
      className={`footer-ad ${className}`}
      style={{ minHeight: '90px' }}
    />
  );
};

export default GoogleAdSense;

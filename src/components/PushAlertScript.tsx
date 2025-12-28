import { useEffect } from 'react';
import { useSiteSetting } from '@/hooks/useSiteSettings';

const PushAlertScript = () => {
  const pushalertEnabled = useSiteSetting('pushalert_enabled');
  const pushalertWebsiteId = useSiteSetting('pushalert_website_id');

  useEffect(() => {
    // Only load if enabled and website ID is present
    if (pushalertEnabled !== 'true' || !pushalertWebsiteId) {
      return;
    }

    // Check if script already exists
    if (document.getElementById('pushalert-script')) {
      return;
    }

    // Create and inject PushAlert script
    const script = document.createElement('script');
    script.id = 'pushalert-script';
    script.type = 'text/javascript';
    script.async = true;
    script.src = `https://cdn.pushalert.co/integrate_${pushalertWebsiteId}.js`;
    
    document.head.appendChild(script);

    // Cleanup on unmount
    return () => {
      const existingScript = document.getElementById('pushalert-script');
      if (existingScript) {
        existingScript.remove();
      }
    };
  }, [pushalertEnabled, pushalertWebsiteId]);

  return null;
};

export default PushAlertScript;

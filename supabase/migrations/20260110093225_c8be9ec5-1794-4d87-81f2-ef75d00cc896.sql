-- Add Google AdSense settings
INSERT INTO public.site_settings (setting_key, setting_value, setting_type, setting_group, label, description, sort_order)
VALUES 
  ('adsense_enabled', 'false', 'boolean', 'integrations', 'Google AdSense সক্রিয়', 'Google AdSense বিজ্ঞাপন চালু/বন্ধ করুন', 3),
  ('adsense_publisher_id', '', 'text', 'integrations', 'AdSense Publisher ID', 'আপনার Google AdSense Publisher ID (যেমন: ca-pub-XXXXXXXXXXXXXXXX)', 4),
  ('adsense_ad_slot_header', '', 'text', 'integrations', 'Header Ad Slot ID', 'হেডারে বিজ্ঞাপনের জন্য Ad Slot ID', 5),
  ('adsense_ad_slot_sidebar', '', 'text', 'integrations', 'Sidebar Ad Slot ID', 'সাইডবারে বিজ্ঞাপনের জন্য Ad Slot ID', 6),
  ('adsense_ad_slot_content', '', 'text', 'integrations', 'In-Content Ad Slot ID', 'কন্টেন্টের মধ্যে বিজ্ঞাপনের জন্য Ad Slot ID', 7),
  ('adsense_ad_slot_footer', '', 'text', 'integrations', 'Footer Ad Slot ID', 'ফুটারে বিজ্ঞাপনের জন্য Ad Slot ID', 8)
ON CONFLICT (setting_key) DO NOTHING;
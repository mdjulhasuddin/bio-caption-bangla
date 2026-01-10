-- Add Auto Ads setting
INSERT INTO public.site_settings (setting_key, setting_value, setting_type, setting_group, label, description, sort_order)
VALUES ('adsense_auto_ads', 'true', 'boolean', 'integrations', 'Auto Ads সক্রিয়', 'Google কে স্বয়ংক্রিয়ভাবে সেরা জায়গায় বিজ্ঞাপন দেখাতে দিন', 9)
ON CONFLICT (setting_key) DO NOTHING;
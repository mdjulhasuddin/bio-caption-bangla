-- Add contact email setting to site_settings
INSERT INTO public.site_settings (setting_key, setting_value, setting_type, setting_group, label, description, sort_order)
VALUES (
  'contact_email',
  'contact@biocaptionbangla.com',
  'text',
  'general',
  'যোগাযোগ ইমেইল',
  'কন্টাক্ট ফর্ম থেকে মেসেজ এই ইমেইলে আসবে',
  10
)
ON CONFLICT (setting_key) DO NOTHING;
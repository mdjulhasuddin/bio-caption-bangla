-- Add og_image field to platforms table for custom OG background images
ALTER TABLE public.platforms
ADD COLUMN og_image text DEFAULT NULL;

-- Add comment for documentation
COMMENT ON COLUMN public.platforms.og_image IS 'Custom OG image URL for platform pages';
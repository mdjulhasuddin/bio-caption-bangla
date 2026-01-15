-- Add custom content column to platforms table for instructions/details
ALTER TABLE public.platforms
ADD COLUMN IF NOT EXISTS custom_content text DEFAULT NULL;

-- Add a comment to describe the column
COMMENT ON COLUMN public.platforms.custom_content IS 'Custom HTML content for platform instructions and details';
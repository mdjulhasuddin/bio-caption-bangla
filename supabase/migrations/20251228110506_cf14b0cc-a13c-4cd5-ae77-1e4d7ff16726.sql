-- Create storage bucket for generated bio images
INSERT INTO storage.buckets (id, name, public) 
VALUES ('bio-images', 'bio-images', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload images
CREATE POLICY "Users can upload their own bio images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'bio-images' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Allow anyone to view bio images (public bucket)
CREATE POLICY "Anyone can view bio images"
ON storage.objects
FOR SELECT
USING (bucket_id = 'bio-images');

-- Allow users to delete their own images
CREATE POLICY "Users can delete their own bio images"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'bio-images' AND auth.uid()::text = (storage.foldername(name))[1]);
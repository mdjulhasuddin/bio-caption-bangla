-- Create fonts table for Bengali typography
CREATE TABLE public.custom_fonts (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    font_file_url TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.custom_fonts ENABLE ROW LEVEL SECURITY;

-- Admins can manage fonts
CREATE POLICY "Admins can manage fonts" 
ON public.custom_fonts 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Anyone can view active fonts (needed for image generation)
CREATE POLICY "Anyone can view active fonts" 
ON public.custom_fonts 
FOR SELECT 
USING (is_active = true);

-- Add trigger for updated_at
CREATE TRIGGER update_custom_fonts_updated_at
BEFORE UPDATE ON public.custom_fonts
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create storage bucket for fonts
INSERT INTO storage.buckets (id, name, public) VALUES ('fonts', 'fonts', true);

-- Storage policies for fonts bucket
CREATE POLICY "Anyone can view fonts" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'fonts');

CREATE POLICY "Admins can upload fonts" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'fonts' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete fonts" 
ON storage.objects 
FOR DELETE 
USING (bucket_id = 'fonts' AND has_role(auth.uid(), 'admin'::app_role));
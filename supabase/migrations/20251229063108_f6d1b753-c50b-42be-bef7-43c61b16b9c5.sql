-- Allow anyone to view profiles for users who have published statuses
CREATE POLICY "View profiles for published statuses" 
ON public.profiles 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.user_statuses 
    WHERE user_statuses.user_id = profiles.user_id 
    AND user_statuses.is_published = true
  )
);
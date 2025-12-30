-- Remove author_email column from comments table since it's not used and exposes PII risk
ALTER TABLE public.comments DROP COLUMN author_email;

-- Update the validation trigger to remove author_email validation
CREATE OR REPLACE FUNCTION public.validate_comment_input()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Validate author_name length
  IF length(NEW.author_name) > 100 THEN
    RAISE EXCEPTION 'Author name must be 100 characters or less';
  END IF;
  
  -- Validate content length
  IF length(NEW.content) > 5000 THEN
    RAISE EXCEPTION 'Comment content must be 5000 characters or less';
  END IF;
  
  RETURN NEW;
END;
$function$;
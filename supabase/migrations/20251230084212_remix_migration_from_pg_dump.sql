CREATE EXTENSION IF NOT EXISTS "pg_graphql" WITH SCHEMA "graphql";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";
CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";
CREATE EXTENSION IF NOT EXISTS "plpgsql" WITH SCHEMA "pg_catalog";
CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";
BEGIN;

--
-- PostgreSQL database dump
--


-- Dumped from database version 17.6
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--



--
-- Name: app_role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.app_role AS ENUM (
    'admin',
    'user'
);


--
-- Name: generate_slug(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.generate_slug(title text) RETURNS text
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
BEGIN
    RETURN lower(regexp_replace(title, '[^a-zA-Z0-9\u0980-\u09FF]+', '-', 'g'));
END;
$$;


--
-- Name: get_public_stats(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_public_stats() RETURNS json
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  result json;
  user_offset integer;
  bio_offset integer;
  platform_offset integer;
  status_offset integer;
BEGIN
  -- Get offsets (using SECURITY DEFINER allows this function to read offsets even with restricted RLS)
  SELECT COALESCE(offset_value, 0) INTO user_offset FROM stat_offsets WHERE stat_key = 'total_users';
  SELECT COALESCE(offset_value, 0) INTO bio_offset FROM stat_offsets WHERE stat_key = 'total_bios_generated';
  SELECT COALESCE(offset_value, 0) INTO platform_offset FROM stat_offsets WHERE stat_key = 'total_platforms';
  SELECT COALESCE(offset_value, 0) INTO status_offset FROM stat_offsets WHERE stat_key = 'total_published_statuses';

  -- Use profiles table instead of auth.users to respect RLS principles
  SELECT json_build_object(
    'total_users', (SELECT COUNT(*) FROM public.profiles) + COALESCE(user_offset, 0),
    'total_bios_generated', (SELECT COUNT(*) FROM fallback_usage) + COALESCE(bio_offset, 0),
    'total_platforms', (SELECT COUNT(*) FROM platforms WHERE is_active = true) + COALESCE(platform_offset, 0),
    'total_published_statuses', (SELECT COUNT(*) FROM user_statuses WHERE is_published = true) + COALESCE(status_offset, 0)
  ) INTO result;
  
  RETURN result;
END;
$$;


--
-- Name: handle_new_user(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.handle_new_user() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
    INSERT INTO public.profiles (user_id, display_name)
    VALUES (
        NEW.id, 
        COALESCE(
            NEW.raw_user_meta_data ->> 'display_name',
            'ব্যবহারকারী_' || substring(NEW.id::text, 1, 8)
        )
    )
    ON CONFLICT (user_id) DO NOTHING;
    RETURN NEW;
END;
$$;


--
-- Name: has_role(uuid, public.app_role); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;


--
-- Name: search_posts(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.search_posts(search_query text) RETURNS TABLE(id uuid, title text, slug text, excerpt text, content text, featured_image text, published_at timestamp with time zone, created_at timestamp with time zone, category_id uuid, rank real)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id,
    p.title,
    p.slug,
    p.excerpt,
    p.content,
    p.featured_image,
    p.published_at,
    p.created_at,
    p.category_id,
    ts_rank(p.search_vector, plainto_tsquery('simple', search_query)) +
    CASE 
      WHEN p.title ILIKE '%' || search_query || '%' THEN 0.5
      ELSE 0 
    END +
    CASE 
      WHEN p.excerpt ILIKE '%' || search_query || '%' THEN 0.3
      ELSE 0 
    END AS rank
  FROM public.posts p
  WHERE 
    p.status = 'published'
    AND (
      p.search_vector @@ plainto_tsquery('simple', search_query)
      OR p.title ILIKE '%' || search_query || '%'
      OR p.excerpt ILIKE '%' || search_query || '%'
      OR p.content ILIKE '%' || search_query || '%'
    )
  ORDER BY rank DESC, p.published_at DESC;
END;
$$;


--
-- Name: update_posts_search_vector(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_posts_search_vector() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
BEGIN
  NEW.search_vector := 
    setweight(to_tsvector('simple', COALESCE(NEW.title, '')), 'A') ||
    setweight(to_tsvector('simple', COALESCE(NEW.excerpt, '')), 'B') ||
    setweight(to_tsvector('simple', COALESCE(NEW.content, '')), 'C') ||
    setweight(to_tsvector('simple', COALESCE(NEW.meta_title, '')), 'B') ||
    setweight(to_tsvector('simple', COALESCE(NEW.meta_description, '')), 'B') ||
    setweight(to_tsvector('simple', COALESCE(NEW.focus_keyword, '')), 'A');
  RETURN NEW;
END;
$$;


--
-- Name: update_updated_at_column(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_updated_at_column() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;


--
-- Name: validate_comment_input(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.validate_comment_input() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
BEGIN
  -- Validate author_name length
  IF length(NEW.author_name) > 100 THEN
    RAISE EXCEPTION 'Author name must be 100 characters or less';
  END IF;
  
  -- Validate content length
  IF length(NEW.content) > 5000 THEN
    RAISE EXCEPTION 'Comment content must be 5000 characters or less';
  END IF;
  
  -- Validate author_email length if provided
  IF NEW.author_email IS NOT NULL AND length(NEW.author_email) > 255 THEN
    RAISE EXCEPTION 'Author email must be 255 characters or less';
  END IF;
  
  RETURN NEW;
END;
$$;


SET default_table_access_method = heap;

--
-- Name: app_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.app_settings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    key text NOT NULL,
    value jsonb DEFAULT '{}'::jsonb NOT NULL,
    description text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.categories (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    description text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: comments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.comments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    post_id uuid NOT NULL,
    author_name text NOT NULL,
    author_email text,
    content text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    parent_id uuid
);


--
-- Name: custom_fonts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.custom_fonts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    font_file_url text NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: fallback_bios; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fallback_bios (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    platform text NOT NULL,
    topic text NOT NULL,
    content text NOT NULL,
    language text DEFAULT 'bn'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: fallback_image_templates; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fallback_image_templates (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    platform text NOT NULL,
    mood text NOT NULL,
    background_image_url text NOT NULL,
    text_color text DEFAULT '#FFFFFF'::text,
    text_shadow text DEFAULT '2px 2px 4px rgba(0,0,0,0.5)'::text,
    font_family text DEFAULT 'Arial, sans-serif'::text,
    font_size text DEFAULT '24px'::text,
    text_position text DEFAULT 'center'::text,
    overlay_color text DEFAULT 'rgba(0,0,0,0.3)'::text,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: fallback_usage; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fallback_usage (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    platform text NOT NULL,
    topic text NOT NULL,
    fallback_bio_id uuid,
    user_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: image_generations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.image_generations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    bio_text text NOT NULL,
    platform text,
    image_url text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: moods; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.moods (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    label text NOT NULL,
    description text,
    is_active boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    platform_id uuid,
    emoji text DEFAULT '✨'::text
);


--
-- Name: newsletter_subscribers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.newsletter_subscribers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email text NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    subscribed_at timestamp with time zone DEFAULT now() NOT NULL,
    unsubscribed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: platforms; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.platforms (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    label text NOT NULL,
    icon text,
    is_active boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: post_reactions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.post_reactions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    post_id uuid NOT NULL,
    user_identifier text NOT NULL,
    reaction_type text DEFAULT 'like'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: post_tags; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.post_tags (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    post_id uuid NOT NULL,
    tag_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: posts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.posts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    slug text NOT NULL,
    content text NOT NULL,
    excerpt text,
    featured_image text,
    author_id uuid,
    status text DEFAULT 'draft'::text NOT NULL,
    published_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    category_id uuid,
    meta_title text,
    meta_description text,
    focus_keyword text,
    seo_score integer DEFAULT 0,
    view_count integer DEFAULT 0 NOT NULL,
    show_toc boolean DEFAULT false NOT NULL,
    search_vector tsvector,
    CONSTRAINT posts_status_check CHECK ((status = ANY (ARRAY['draft'::text, 'published'::text])))
);


--
-- Name: profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.profiles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    display_name text,
    bio text,
    avatar_url text,
    website text,
    location text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    can_generate_images boolean DEFAULT true NOT NULL,
    custom_image_limit integer
);


--
-- Name: site_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.site_settings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    setting_key text NOT NULL,
    setting_value text,
    setting_type text DEFAULT 'text'::text NOT NULL,
    setting_group text DEFAULT 'general'::text NOT NULL,
    label text NOT NULL,
    description text,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: stat_offsets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.stat_offsets (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    stat_key text NOT NULL,
    offset_value integer DEFAULT 0 NOT NULL,
    description text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: tags; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tags (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: user_roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_roles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    role public.app_role NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: user_statuses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_statuses (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    content text NOT NULL,
    platform text,
    mood text,
    is_published boolean DEFAULT false NOT NULL,
    published_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: app_settings app_settings_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.app_settings
    ADD CONSTRAINT app_settings_key_key UNIQUE (key);


--
-- Name: app_settings app_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.app_settings
    ADD CONSTRAINT app_settings_pkey PRIMARY KEY (id);


--
-- Name: categories categories_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_name_key UNIQUE (name);


--
-- Name: categories categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_pkey PRIMARY KEY (id);


--
-- Name: categories categories_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_slug_key UNIQUE (slug);


--
-- Name: comments comments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.comments
    ADD CONSTRAINT comments_pkey PRIMARY KEY (id);


--
-- Name: custom_fonts custom_fonts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.custom_fonts
    ADD CONSTRAINT custom_fonts_pkey PRIMARY KEY (id);


--
-- Name: fallback_bios fallback_bios_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fallback_bios
    ADD CONSTRAINT fallback_bios_pkey PRIMARY KEY (id);


--
-- Name: fallback_image_templates fallback_image_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fallback_image_templates
    ADD CONSTRAINT fallback_image_templates_pkey PRIMARY KEY (id);


--
-- Name: fallback_usage fallback_usage_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fallback_usage
    ADD CONSTRAINT fallback_usage_pkey PRIMARY KEY (id);


--
-- Name: image_generations image_generations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.image_generations
    ADD CONSTRAINT image_generations_pkey PRIMARY KEY (id);


--
-- Name: moods moods_name_platform_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.moods
    ADD CONSTRAINT moods_name_platform_unique UNIQUE (name, platform_id);


--
-- Name: moods moods_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.moods
    ADD CONSTRAINT moods_pkey PRIMARY KEY (id);


--
-- Name: newsletter_subscribers newsletter_subscribers_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.newsletter_subscribers
    ADD CONSTRAINT newsletter_subscribers_email_key UNIQUE (email);


--
-- Name: newsletter_subscribers newsletter_subscribers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.newsletter_subscribers
    ADD CONSTRAINT newsletter_subscribers_pkey PRIMARY KEY (id);


--
-- Name: platforms platforms_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.platforms
    ADD CONSTRAINT platforms_name_key UNIQUE (name);


--
-- Name: platforms platforms_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.platforms
    ADD CONSTRAINT platforms_pkey PRIMARY KEY (id);


--
-- Name: post_reactions post_reactions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.post_reactions
    ADD CONSTRAINT post_reactions_pkey PRIMARY KEY (id);


--
-- Name: post_reactions post_reactions_post_id_user_identifier_reaction_type_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.post_reactions
    ADD CONSTRAINT post_reactions_post_id_user_identifier_reaction_type_key UNIQUE (post_id, user_identifier, reaction_type);


--
-- Name: post_tags post_tags_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.post_tags
    ADD CONSTRAINT post_tags_pkey PRIMARY KEY (id);


--
-- Name: post_tags post_tags_post_id_tag_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.post_tags
    ADD CONSTRAINT post_tags_post_id_tag_id_key UNIQUE (post_id, tag_id);


--
-- Name: posts posts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.posts
    ADD CONSTRAINT posts_pkey PRIMARY KEY (id);


--
-- Name: posts posts_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.posts
    ADD CONSTRAINT posts_slug_key UNIQUE (slug);


--
-- Name: profiles profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);


--
-- Name: profiles profiles_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_user_id_key UNIQUE (user_id);


--
-- Name: site_settings site_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_settings
    ADD CONSTRAINT site_settings_pkey PRIMARY KEY (id);


--
-- Name: site_settings site_settings_setting_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_settings
    ADD CONSTRAINT site_settings_setting_key_key UNIQUE (setting_key);


--
-- Name: stat_offsets stat_offsets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.stat_offsets
    ADD CONSTRAINT stat_offsets_pkey PRIMARY KEY (id);


--
-- Name: stat_offsets stat_offsets_stat_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.stat_offsets
    ADD CONSTRAINT stat_offsets_stat_key_key UNIQUE (stat_key);


--
-- Name: tags tags_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tags
    ADD CONSTRAINT tags_name_key UNIQUE (name);


--
-- Name: tags tags_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tags
    ADD CONSTRAINT tags_pkey PRIMARY KEY (id);


--
-- Name: tags tags_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tags
    ADD CONSTRAINT tags_slug_key UNIQUE (slug);


--
-- Name: user_roles user_roles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_pkey PRIMARY KEY (id);


--
-- Name: user_roles user_roles_user_id_role_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_user_id_role_key UNIQUE (user_id, role);


--
-- Name: user_statuses user_statuses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_statuses
    ADD CONSTRAINT user_statuses_pkey PRIMARY KEY (id);


--
-- Name: idx_comments_parent_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_comments_parent_id ON public.comments USING btree (parent_id);


--
-- Name: idx_comments_post_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_comments_post_id ON public.comments USING btree (post_id);


--
-- Name: idx_comments_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_comments_status ON public.comments USING btree (status);


--
-- Name: idx_fallback_bios_platform_topic; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_fallback_bios_platform_topic ON public.fallback_bios USING btree (platform, topic);


--
-- Name: idx_fallback_usage_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_fallback_usage_created_at ON public.fallback_usage USING btree (created_at);


--
-- Name: idx_fallback_usage_platform_topic; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_fallback_usage_platform_topic ON public.fallback_usage USING btree (platform, topic);


--
-- Name: idx_image_generations_user_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_image_generations_user_date ON public.image_generations USING btree (user_id, created_at);


--
-- Name: idx_moods_platform_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_moods_platform_id ON public.moods USING btree (platform_id);


--
-- Name: idx_posts_view_count; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_posts_view_count ON public.posts USING btree (view_count DESC);


--
-- Name: posts_search_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX posts_search_idx ON public.posts USING gin (search_vector);


--
-- Name: posts posts_search_vector_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER posts_search_vector_update BEFORE INSERT OR UPDATE ON public.posts FOR EACH ROW EXECUTE FUNCTION public.update_posts_search_vector();


--
-- Name: app_settings update_app_settings_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_app_settings_updated_at BEFORE UPDATE ON public.app_settings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: comments update_comments_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_comments_updated_at BEFORE UPDATE ON public.comments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: custom_fonts update_custom_fonts_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_custom_fonts_updated_at BEFORE UPDATE ON public.custom_fonts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: fallback_image_templates update_fallback_image_templates_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_fallback_image_templates_updated_at BEFORE UPDATE ON public.fallback_image_templates FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: moods update_moods_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_moods_updated_at BEFORE UPDATE ON public.moods FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: newsletter_subscribers update_newsletter_subscribers_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_newsletter_subscribers_updated_at BEFORE UPDATE ON public.newsletter_subscribers FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: platforms update_platforms_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_platforms_updated_at BEFORE UPDATE ON public.platforms FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: posts update_posts_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_posts_updated_at BEFORE UPDATE ON public.posts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: profiles update_profiles_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: site_settings update_site_settings_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_site_settings_updated_at BEFORE UPDATE ON public.site_settings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: stat_offsets update_stat_offsets_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_stat_offsets_updated_at BEFORE UPDATE ON public.stat_offsets FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: user_statuses update_user_statuses_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_user_statuses_updated_at BEFORE UPDATE ON public.user_statuses FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: comments validate_comment_input_trigger; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER validate_comment_input_trigger BEFORE INSERT OR UPDATE ON public.comments FOR EACH ROW EXECUTE FUNCTION public.validate_comment_input();


--
-- Name: comments comments_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.comments
    ADD CONSTRAINT comments_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.comments(id) ON DELETE CASCADE;


--
-- Name: comments comments_post_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.comments
    ADD CONSTRAINT comments_post_id_fkey FOREIGN KEY (post_id) REFERENCES public.posts(id) ON DELETE CASCADE;


--
-- Name: fallback_usage fallback_usage_fallback_bio_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fallback_usage
    ADD CONSTRAINT fallback_usage_fallback_bio_id_fkey FOREIGN KEY (fallback_bio_id) REFERENCES public.fallback_bios(id) ON DELETE SET NULL;


--
-- Name: image_generations image_generations_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.image_generations
    ADD CONSTRAINT image_generations_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: moods moods_platform_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.moods
    ADD CONSTRAINT moods_platform_id_fkey FOREIGN KEY (platform_id) REFERENCES public.platforms(id) ON DELETE CASCADE;


--
-- Name: post_reactions post_reactions_post_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.post_reactions
    ADD CONSTRAINT post_reactions_post_id_fkey FOREIGN KEY (post_id) REFERENCES public.posts(id) ON DELETE CASCADE;


--
-- Name: post_tags post_tags_post_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.post_tags
    ADD CONSTRAINT post_tags_post_id_fkey FOREIGN KEY (post_id) REFERENCES public.posts(id) ON DELETE CASCADE;


--
-- Name: post_tags post_tags_tag_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.post_tags
    ADD CONSTRAINT post_tags_tag_id_fkey FOREIGN KEY (tag_id) REFERENCES public.tags(id) ON DELETE CASCADE;


--
-- Name: posts posts_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.posts
    ADD CONSTRAINT posts_author_id_fkey FOREIGN KEY (author_id) REFERENCES auth.users(id) ON DELETE SET NULL;


--
-- Name: posts posts_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.posts
    ADD CONSTRAINT posts_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(id) ON DELETE SET NULL;


--
-- Name: profiles profiles_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: user_roles user_roles_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: user_statuses user_statuses_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_statuses
    ADD CONSTRAINT user_statuses_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: image_generations Admins can delete all generations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete all generations" ON public.image_generations FOR DELETE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: fallback_usage Admins can delete fallback usage; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete fallback usage" ON public.fallback_usage FOR DELETE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: profiles Admins can delete profiles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete profiles" ON public.profiles FOR DELETE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: site_settings Admins can delete site settings; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete site settings" ON public.site_settings FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: newsletter_subscribers Admins can delete subscribers; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete subscribers" ON public.newsletter_subscribers FOR DELETE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: site_settings Admins can insert site settings; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert site settings" ON public.site_settings FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: posts Admins can manage all posts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can manage all posts" ON public.posts USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: categories Admins can manage categories; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can manage categories" ON public.categories USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: comments Admins can manage comments; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can manage comments" ON public.comments USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: fallback_bios Admins can manage fallback bios; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can manage fallback bios" ON public.fallback_bios USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: custom_fonts Admins can manage fonts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can manage fonts" ON public.custom_fonts USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: moods Admins can manage moods; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can manage moods" ON public.moods USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: platforms Admins can manage platforms; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can manage platforms" ON public.platforms USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: post_tags Admins can manage post tags; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can manage post tags" ON public.post_tags USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: post_reactions Admins can manage reactions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can manage reactions" ON public.post_reactions USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: app_settings Admins can manage settings; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can manage settings" ON public.app_settings USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: stat_offsets Admins can manage stat offsets; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can manage stat offsets" ON public.stat_offsets USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: tags Admins can manage tags; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can manage tags" ON public.tags USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: fallback_image_templates Admins can manage templates; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can manage templates" ON public.fallback_image_templates USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: profiles Admins can update all profiles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update all profiles" ON public.profiles FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: user_statuses Admins can update all statuses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update all statuses" ON public.user_statuses FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: site_settings Admins can update site settings; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update site settings" ON public.site_settings FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: newsletter_subscribers Admins can update subscribers; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update subscribers" ON public.newsletter_subscribers FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: fallback_usage Admins can view all fallback usage; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can view all fallback usage" ON public.fallback_usage FOR SELECT USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: image_generations Admins can view all generations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can view all generations" ON public.image_generations FOR SELECT USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: profiles Admins can view all profiles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: user_statuses Admins can view all statuses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can view all statuses" ON public.user_statuses FOR SELECT USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: newsletter_subscribers Admins can view all subscribers; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can view all subscribers" ON public.newsletter_subscribers FOR SELECT USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: post_reactions Anyone can add reactions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can add reactions" ON public.post_reactions FOR INSERT WITH CHECK (true);


--
-- Name: fallback_usage Anyone can insert fallback usage; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can insert fallback usage" ON public.fallback_usage FOR INSERT WITH CHECK (true);


--
-- Name: app_settings Anyone can read public settings; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can read public settings" ON public.app_settings FOR SELECT USING ((key = ANY (ARRAY['image_generation_enabled'::text, 'daily_image_limit'::text, 'ai_enabled'::text])));


--
-- Name: site_settings Anyone can read site settings; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can read site settings" ON public.site_settings FOR SELECT USING (true);


--
-- Name: comments Anyone can submit comments; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can submit comments" ON public.comments FOR INSERT WITH CHECK (true);


--
-- Name: newsletter_subscribers Anyone can subscribe to newsletter; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can subscribe to newsletter" ON public.newsletter_subscribers FOR INSERT WITH CHECK (true);


--
-- Name: custom_fonts Anyone can view active fonts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can view active fonts" ON public.custom_fonts FOR SELECT USING ((is_active = true));


--
-- Name: moods Anyone can view active moods; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can view active moods" ON public.moods FOR SELECT USING ((is_active = true));


--
-- Name: platforms Anyone can view active platforms; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can view active platforms" ON public.platforms FOR SELECT USING ((is_active = true));


--
-- Name: fallback_image_templates Anyone can view active templates; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can view active templates" ON public.fallback_image_templates FOR SELECT USING ((is_active = true));


--
-- Name: comments Anyone can view approved comments; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can view approved comments" ON public.comments FOR SELECT USING ((status = 'approved'::text));


--
-- Name: categories Anyone can view categories; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can view categories" ON public.categories FOR SELECT USING (true);


--
-- Name: fallback_bios Anyone can view fallback bios; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can view fallback bios" ON public.fallback_bios FOR SELECT USING (true);


--
-- Name: post_tags Anyone can view post tags; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can view post tags" ON public.post_tags FOR SELECT USING (true);


--
-- Name: posts Anyone can view published posts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can view published posts" ON public.posts FOR SELECT USING ((status = 'published'::text));


--
-- Name: user_statuses Anyone can view published statuses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can view published statuses" ON public.user_statuses FOR SELECT USING ((is_published = true));


--
-- Name: post_reactions Anyone can view reactions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can view reactions" ON public.post_reactions FOR SELECT USING (true);


--
-- Name: tags Anyone can view tags; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can view tags" ON public.tags FOR SELECT USING (true);


--
-- Name: user_roles Only admins can assign roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Only admins can assign roles" ON public.user_roles FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: user_roles Only admins can delete roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Only admins can delete roles" ON public.user_roles FOR DELETE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: user_roles Only admins can update roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Only admins can update roles" ON public.user_roles FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: app_settings Only admins can view settings; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Only admins can view settings" ON public.app_settings FOR SELECT USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: stat_offsets Only admins can view stat offsets; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Only admins can view stat offsets" ON public.stat_offsets FOR SELECT USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: image_generations Users can delete their own generations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can delete their own generations" ON public.image_generations FOR DELETE USING ((auth.uid() = user_id));


--
-- Name: user_statuses Users can delete their own statuses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can delete their own statuses" ON public.user_statuses FOR DELETE USING ((auth.uid() = user_id));


--
-- Name: image_generations Users can insert their own generations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can insert their own generations" ON public.image_generations FOR INSERT WITH CHECK ((auth.uid() = user_id));


--
-- Name: profiles Users can insert their own profile; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT WITH CHECK ((auth.uid() = user_id));


--
-- Name: user_statuses Users can insert their own statuses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can insert their own statuses" ON public.user_statuses FOR INSERT WITH CHECK ((auth.uid() = user_id));


--
-- Name: post_reactions Users can remove their own reactions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can remove their own reactions" ON public.post_reactions FOR DELETE USING ((user_identifier IS NOT NULL));


--
-- Name: profiles Users can update their own profile; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING ((auth.uid() = user_id));


--
-- Name: user_statuses Users can update their own statuses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update their own statuses" ON public.user_statuses FOR UPDATE USING ((auth.uid() = user_id));


--
-- Name: profiles Users can view own profile; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING ((auth.uid() = user_id));


--
-- Name: image_generations Users can view their own generations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own generations" ON public.image_generations FOR SELECT USING ((auth.uid() = user_id));


--
-- Name: user_roles Users can view their own roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own roles" ON public.user_roles FOR SELECT USING ((auth.uid() = user_id));


--
-- Name: user_statuses Users can view their own statuses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own statuses" ON public.user_statuses FOR SELECT USING ((auth.uid() = user_id));


--
-- Name: profiles View author profiles for published posts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "View author profiles for published posts" ON public.profiles FOR SELECT USING ((EXISTS ( SELECT 1
   FROM public.posts
  WHERE ((posts.author_id = profiles.user_id) AND (posts.status = 'published'::text)))));


--
-- Name: profiles View profiles for published statuses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "View profiles for published statuses" ON public.profiles FOR SELECT USING ((EXISTS ( SELECT 1
   FROM public.user_statuses
  WHERE ((user_statuses.user_id = profiles.user_id) AND (user_statuses.is_published = true)))));


--
-- Name: app_settings; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

--
-- Name: categories; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

--
-- Name: comments; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

--
-- Name: custom_fonts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.custom_fonts ENABLE ROW LEVEL SECURITY;

--
-- Name: fallback_bios; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.fallback_bios ENABLE ROW LEVEL SECURITY;

--
-- Name: fallback_image_templates; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.fallback_image_templates ENABLE ROW LEVEL SECURITY;

--
-- Name: fallback_usage; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.fallback_usage ENABLE ROW LEVEL SECURITY;

--
-- Name: image_generations; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.image_generations ENABLE ROW LEVEL SECURITY;

--
-- Name: moods; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.moods ENABLE ROW LEVEL SECURITY;

--
-- Name: newsletter_subscribers; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;

--
-- Name: platforms; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.platforms ENABLE ROW LEVEL SECURITY;

--
-- Name: post_reactions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.post_reactions ENABLE ROW LEVEL SECURITY;

--
-- Name: post_tags; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.post_tags ENABLE ROW LEVEL SECURITY;

--
-- Name: posts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

--
-- Name: profiles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

--
-- Name: site_settings; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

--
-- Name: stat_offsets; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.stat_offsets ENABLE ROW LEVEL SECURITY;

--
-- Name: tags; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;

--
-- Name: user_roles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

--
-- Name: user_statuses; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.user_statuses ENABLE ROW LEVEL SECURITY;

--
-- PostgreSQL database dump complete
--




COMMIT;
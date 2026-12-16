-- PANDU TKA V1.2.1: lightweight editorial posts and hero carousel.
-- This migration is intentionally additive. It does not alter authentication or exam flows.

CREATE TABLE IF NOT EXISTS public.news_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title varchar(180) NOT NULL,
  slug varchar(180) NOT NULL UNIQUE,
  excerpt varchar(320) NOT NULL DEFAULT '',
  content_html text NOT NULL DEFAULT '',
  category varchar(40) NOT NULL DEFAULT 'Berita',
  featured_image_url text,
  status varchar(16) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  is_hero boolean NOT NULL DEFAULT false,
  hero_order smallint,
  published_at timestamptz,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT news_articles_slug_format CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  CONSTRAINT news_articles_hero_order_check CHECK (hero_order IS NULL OR hero_order BETWEEN 1 AND 3),
  CONSTRAINT news_articles_category_check CHECK (category IN ('Berita', 'Pengumuman', 'Kegiatan', 'Informasi')),
  CONSTRAINT news_articles_content_size_check CHECK (octet_length(content_html) <= 300000)
);

CREATE INDEX IF NOT EXISTS news_articles_public_idx
  ON public.news_articles (published_at DESC, updated_at DESC)
  WHERE status = 'published';

CREATE UNIQUE INDEX IF NOT EXISTS news_articles_hero_order_uidx
  ON public.news_articles (hero_order)
  WHERE status = 'published' AND is_hero = true AND hero_order IS NOT NULL;

-- Preserve current active hero announcements as published articles during the transition.
INSERT INTO public.news_articles (
  title, slug, excerpt, content_html, category, featured_image_url,
  status, is_hero, hero_order, published_at, created_by
)
SELECT
  legacy.title,
  COALESCE(
    NULLIF(trim(both '-' from regexp_replace(lower(legacy.title), '[^a-z0-9]+', '-', 'g')), ''),
    'pengumuman'
  ) || '-' || substr(replace(legacy.id::text, '-', ''), 1, 8),
  left(trim(COALESCE(legacy.subtitle, '')), 320),
  '',
  'Pengumuman',
  legacy.image_url,
  'published',
  legacy.position <= 3,
  CASE WHEN legacy.position <= 3 THEN legacy.position::smallint ELSE NULL END,
  legacy.updated_at,
  legacy.created_by
FROM (
  SELECT h.*, row_number() OVER (ORDER BY h.sort_order ASC, h.updated_at DESC, h.id) AS position
  FROM public.hero_announcements h
  WHERE h.is_active = true
) legacy
ON CONFLICT (slug) DO NOTHING;

ALTER TABLE public.news_articles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.news_articles FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.news_sanitize_html(p_html text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path TO ''
AS $$
DECLARE
  v_html text := COALESCE(p_html, '');
BEGIN
  v_html := regexp_replace(v_html, '<(script|style|iframe|object|embed|form)[^>]*>.*?</\1\s*>', '', 'gi');
  v_html := regexp_replace(v_html, '<(script|style|iframe|object|embed|form)[^>]*/?>', '', 'gi');
  v_html := regexp_replace(v_html, '\s+on[a-z]+\s*=\s*("[^"]*"|''[^'']*''|[^\s>]+)', '', 'gi');
  v_html := regexp_replace(v_html, '(href|src)\s*=\s*(''|")\s*(javascript:|vbscript:|data:)[^''"]*(''|")', '', 'gi');
  v_html := regexp_replace(v_html, '(href|src)\s*=\s*(javascript:|vbscript:|data:)[^\s>]*', '', 'gi');
  v_html := regexp_replace(v_html, 'javascript\s*:', '', 'gi');
  RETURN v_html;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_list_news_articles_secure(p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_admin_id uuid;
  v_items jsonb;
BEGIN
  v_admin_id := public.staff_require_role_session(p_session_token, 'super_admin');
  SELECT COALESCE(jsonb_agg(to_jsonb(a) ORDER BY a.updated_at DESC), '[]'::jsonb)
    INTO v_items
    FROM public.news_articles a;
  RETURN jsonb_build_object('success', true, 'articles', v_items);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_upsert_news_article_secure(
  p_session_token text,
  p_article_id uuid,
  p_title text,
  p_slug text,
  p_excerpt text,
  p_content_html text,
  p_category text,
  p_featured_image_url text,
  p_status text,
  p_is_hero boolean,
  p_hero_order integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_admin_id uuid;
  v_slug text;
  v_status text;
  v_is_hero boolean;
  v_order integer;
  v_html text;
  v_published_at timestamptz;
  v_id uuid;
  v_count integer;
BEGIN
  v_admin_id := public.staff_require_role_session(p_session_token, 'super_admin');
  IF length(trim(COALESCE(p_title, ''))) < 3 OR length(trim(COALESCE(p_title, ''))) > 180 THEN
    RETURN jsonb_build_object('success', false, 'message', 'Judul artikel harus 3–180 karakter.');
  END IF;

  v_slug := lower(trim(COALESCE(p_slug, '')));
  IF v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' OR length(v_slug) > 180 THEN
    RETURN jsonb_build_object('success', false, 'message', 'Slug artikel tidak valid.');
  END IF;

  v_status := lower(trim(COALESCE(p_status, 'draft')));
  IF v_status NOT IN ('draft', 'published') THEN
    RETURN jsonb_build_object('success', false, 'message', 'Status artikel tidak valid.');
  END IF;

  IF COALESCE(p_category, 'Berita') NOT IN ('Berita', 'Pengumuman', 'Kegiatan', 'Informasi') THEN
    RETURN jsonb_build_object('success', false, 'message', 'Kategori artikel tidak valid.');
  END IF;

  v_html := public.news_sanitize_html(COALESCE(p_content_html, ''));
  IF octet_length(v_html) > 300000 THEN
    RETURN jsonb_build_object('success', false, 'message', 'Isi artikel terlalu besar. Ringankan gambar atau konten.');
  END IF;

  v_is_hero := COALESCE(p_is_hero, false) AND v_status = 'published';
  v_order := CASE WHEN v_is_hero THEN p_hero_order ELSE NULL END;
  IF v_is_hero AND (v_order IS NULL OR v_order < 1 OR v_order > 3) THEN
    RETURN jsonb_build_object('success', false, 'message', 'Urutan Hero harus 1, 2, atau 3.');
  END IF;

  IF v_is_hero THEN
    SELECT count(*) INTO v_count
    FROM public.news_articles
    WHERE status = 'published' AND is_hero = true
      AND (p_article_id IS NULL OR id <> p_article_id);
    IF v_count >= 3 THEN
      RETURN jsonb_build_object('success', false, 'message', 'Hero Announcement maksimal 3 artikel. Lepas pilihan artikel lain terlebih dahulu.');
    END IF;
  END IF;

  IF p_article_id IS NULL THEN
    INSERT INTO public.news_articles (
      title, slug, excerpt, content_html, category, featured_image_url,
      status, is_hero, hero_order, published_at, created_by
    ) VALUES (
      trim(p_title), v_slug, left(trim(COALESCE(p_excerpt, '')), 320), v_html,
      COALESCE(p_category, 'Berita'), NULLIF(trim(COALESCE(p_featured_image_url, '')), ''),
      v_status, v_is_hero, v_order,
      CASE WHEN v_status = 'published' THEN now() ELSE NULL END, v_admin_id
    )
    RETURNING id INTO v_id;
  ELSE
    UPDATE public.news_articles
    SET title = trim(p_title),
        slug = v_slug,
        excerpt = left(trim(COALESCE(p_excerpt, '')), 320),
        content_html = v_html,
        category = COALESCE(p_category, 'Berita'),
        featured_image_url = NULLIF(trim(COALESCE(p_featured_image_url, '')), ''),
        status = v_status,
        is_hero = v_is_hero,
        hero_order = v_order,
        published_at = CASE
          WHEN v_status = 'published' THEN COALESCE(published_at, now())
          ELSE NULL
        END,
        updated_at = now()
    WHERE id = p_article_id
    RETURNING id, published_at INTO v_id, v_published_at;

    IF v_id IS NULL THEN
      RETURN jsonb_build_object('success', false, 'message', 'Artikel tidak ditemukan.');
    END IF;
  END IF;

  RETURN jsonb_build_object('success', true, 'id', v_id, 'message',
    CASE WHEN v_status = 'published' THEN 'Artikel berhasil diterbitkan.' ELSE 'Draft artikel berhasil disimpan.' END);
EXCEPTION WHEN unique_violation THEN
  RETURN jsonb_build_object('success', false, 'message', 'Slug atau urutan Hero sudah digunakan artikel lain.');
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_delete_news_article_secure(p_session_token text, p_article_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_admin_id uuid;
BEGIN
  v_admin_id := public.staff_require_role_session(p_session_token, 'super_admin');
  DELETE FROM public.news_articles WHERE id = p_article_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Artikel tidak ditemukan.');
  END IF;
  RETURN jsonb_build_object('success', true, 'message', 'Artikel berhasil dihapus.');
END;
$$;

CREATE OR REPLACE FUNCTION public.public_get_news_articles()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $$
  SELECT jsonb_build_object(
    'success', true,
    'articles', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', a.id, 'title', a.title, 'slug', a.slug, 'excerpt', a.excerpt,
        'category', a.category, 'featured_image_url', a.featured_image_url,
        'published_at', a.published_at
      ) ORDER BY a.published_at DESC NULLS LAST)
      FROM (SELECT * FROM public.news_articles WHERE status = 'published' ORDER BY published_at DESC NULLS LAST LIMIT 50) a
    ), '[]'::jsonb)
  );
$$;

CREATE OR REPLACE FUNCTION public.public_get_news_article(p_slug text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $$
  SELECT CASE WHEN a.id IS NULL
    THEN jsonb_build_object('success', false, 'message', 'Artikel tidak ditemukan.')
    ELSE jsonb_build_object('success', true, 'article', jsonb_build_object(
      'id', a.id, 'title', a.title, 'slug', a.slug, 'excerpt', a.excerpt,
      'content_html', a.content_html, 'category', a.category,
      'featured_image_url', a.featured_image_url, 'published_at', a.published_at
    )) END
  FROM (SELECT 1) seed
  LEFT JOIN public.news_articles a ON a.slug = lower(trim(COALESCE(p_slug, '')))
    AND a.status = 'published';
$$;

CREATE OR REPLACE FUNCTION public.public_get_hero_announcements()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $$
  SELECT jsonb_build_object(
    'success', true,
    'announcements', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', a.id, 'title', a.title, 'subtitle', a.excerpt,
        'cta_label', 'Baca Selengkapnya', 'target_role', 'student',
        'theme_style', 'light_blue', 'is_active', true,
        'sort_order', a.hero_order, 'image_url', a.featured_image_url,
        'cta_url', '/?berita=' || a.slug, 'slug', a.slug
      ) ORDER BY a.hero_order ASC, a.published_at DESC)
      FROM public.news_articles a
      WHERE a.status = 'published' AND a.is_hero = true
    ), '[]'::jsonb)
  );
$$;

REVOKE ALL ON FUNCTION public.news_sanitize_html(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_list_news_articles_secure(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_upsert_news_article_secure(text, uuid, text, text, text, text, text, text, text, boolean, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_delete_news_article_secure(text, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.public_get_news_articles() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.public_get_news_article(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.public_get_hero_announcements() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.admin_list_news_articles_secure(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_upsert_news_article_secure(text, uuid, text, text, text, text, text, text, text, boolean, integer) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_news_article_secure(text, uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.public_get_news_articles() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.public_get_news_article(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.public_get_hero_announcements() TO anon, authenticated;

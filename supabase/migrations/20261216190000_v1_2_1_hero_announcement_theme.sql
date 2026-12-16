-- Persist the selected visual theme for each published hero announcement.
ALTER TABLE public.news_articles
  ADD COLUMN IF NOT EXISTS theme_style text NOT NULL DEFAULT 'light_blue';

ALTER TABLE public.news_articles
  DROP CONSTRAINT IF EXISTS news_articles_theme_style_check;

ALTER TABLE public.news_articles
  ADD CONSTRAINT news_articles_theme_style_check
  CHECK (theme_style IN ('light_blue', 'deep_blue', 'emerald_soft', 'teal_deep', 'amber_soft', 'indigo_deep'));

DROP FUNCTION IF EXISTS public.admin_upsert_news_article_secure(text, uuid, text, text, text, text, text, text, text, boolean, integer);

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
  p_hero_order integer,
  p_theme_style text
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
  v_theme text;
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

  v_theme := COALESCE(NULLIF(trim(p_theme_style), ''), 'light_blue');
  IF v_theme NOT IN ('light_blue', 'deep_blue', 'emerald_soft', 'teal_deep', 'amber_soft', 'indigo_deep') THEN
    RETURN jsonb_build_object('success', false, 'message', 'Pilihan warna Hero tidak valid.');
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
      status, is_hero, hero_order, theme_style, published_at, created_by
    ) VALUES (
      trim(p_title), v_slug, left(trim(COALESCE(p_excerpt, '')), 320), v_html,
      COALESCE(p_category, 'Berita'), NULLIF(trim(COALESCE(p_featured_image_url, '')), ''),
      v_status, v_is_hero, v_order, v_theme,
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
        theme_style = v_theme,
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
        'theme_style', a.theme_style, 'is_active', true,
        'sort_order', a.hero_order, 'image_url', a.featured_image_url,
        'cta_url', '/?berita=' || a.slug, 'slug', a.slug
      ) ORDER BY a.hero_order ASC, a.published_at DESC)
      FROM public.news_articles a
      WHERE a.status = 'published' AND a.is_hero = true
    ), '[]'::jsonb)
  );
$$;

REVOKE ALL ON FUNCTION public.admin_upsert_news_article_secure(text, uuid, text, text, text, text, text, text, text, boolean, integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_upsert_news_article_secure(text, uuid, text, text, text, text, text, text, text, boolean, integer, text) TO anon, authenticated;

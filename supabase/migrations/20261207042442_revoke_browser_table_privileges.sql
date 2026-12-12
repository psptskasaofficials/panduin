-- Supabase instances may have broad pre-existing default ACLs for postgres.
-- Remove inherited direct browser table/sequence access after all baseline objects exist.
REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated;
REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, anon, authenticated;

-- Reapply the one intentional column-only public read used by the landing editor.
REVOKE SELECT (published_packages) ON TABLE public.landing_editor_packages FROM PUBLIC, anon, authenticated;
GRANT SELECT (published_packages) ON TABLE public.landing_editor_packages TO anon, authenticated;

CREATE TABLE public.app_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  version text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  url text NOT NULL CHECK (url ~ '^https://'),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_links TO authenticated;
GRANT ALL ON public.app_links TO service_role;
ALTER TABLE public.app_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read available app links" ON public.app_links FOR SELECT TO authenticated USING (active OR public.has_role(auth.uid(), 'master'));
CREATE POLICY "Master manages app links" ON public.app_links FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'master')) WITH CHECK (public.has_role(auth.uid(), 'master'));
COMMENT ON TABLE public.app_downloads IS 'DEPRECATED: replaced by app_links (external download links)';
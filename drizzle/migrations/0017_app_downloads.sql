CREATE TABLE public.app_downloads (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 title text NOT NULL,
 version text NOT NULL DEFAULT '',
 description text NOT NULL DEFAULT '',
 file_path text NOT NULL UNIQUE,
 file_name text NOT NULL,
 file_size bigint NOT NULL CHECK (file_size > 0 AND file_size <= 52428800),
 active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK (file_path ~ '\.apk$')
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_downloads TO authenticated;
GRANT ALL ON public.app_downloads TO service_role;
ALTER TABLE public.app_downloads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read available applications" ON public.app_downloads FOR SELECT TO authenticated USING (active OR public.has_role(auth.uid(), 'master'));
CREATE POLICY "Master manages applications" ON public.app_downloads FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'master')) WITH CHECK (public.has_role(auth.uid(), 'master'));
CREATE POLICY "Download available APKs" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'downloads' AND (public.has_role(auth.uid(), 'master') OR EXISTS (SELECT 1 FROM public.app_downloads a WHERE a.file_path = name AND a.active)));
CREATE POLICY "Master uploads APKs" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'downloads' AND name ~ '\.apk$' AND public.has_role(auth.uid(), 'master'));
CREATE POLICY "Master removes APKs" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'downloads' AND public.has_role(auth.uid(), 'master'));
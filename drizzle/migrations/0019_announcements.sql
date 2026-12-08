CREATE TABLE IF NOT EXISTS public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  message text NOT NULL DEFAULT '',
  kind text NOT NULL DEFAULT 'geral',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.announcements TO authenticated;
GRANT ALL ON public.announcements TO service_role;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Read active announcements" ON public.announcements;
CREATE POLICY "Read active announcements" ON public.announcements FOR SELECT TO authenticated
  USING (active OR public.has_role(auth.uid(), 'master'::public.app_role));
DROP POLICY IF EXISTS "Master manages announcements" ON public.announcements;
CREATE POLICY "Master manages announcements" ON public.announcements FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'master'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'master'::public.app_role));
CREATE TABLE IF NOT EXISTS public.tutorial_videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'Primeiros Passos',
  url text NOT NULL,
  duration text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tutorial_videos TO authenticated;
GRANT ALL ON public.tutorial_videos TO service_role;
ALTER TABLE public.tutorial_videos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Read active videos" ON public.tutorial_videos;
CREATE POLICY "Read active videos" ON public.tutorial_videos FOR SELECT TO authenticated
  USING (active OR public.has_role(auth.uid(), 'master'::public.app_role));
DROP POLICY IF EXISTS "Master manages videos" ON public.tutorial_videos;
CREATE POLICY "Master manages videos" ON public.tutorial_videos FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'master'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'master'::public.app_role));
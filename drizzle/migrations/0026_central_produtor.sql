CREATE TABLE public.central_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 3 AND 160),
  slug text NOT NULL UNIQUE,
  category text NOT NULL CHECK (category IN ('chamadas-editais','credito-programas','precos-mercado','clima-plantio','cursos-eventos','documentos-prazos')),
  summary text NOT NULL CHECK (char_length(btrim(summary)) BETWEEN 1 AND 240),
  city text NOT NULL DEFAULT '',
  state text NOT NULL DEFAULT 'MT' CHECK (state ~ '^[A-Z]{2}$'),
  deadline timestamptz,
  source_published_on date,
  source_name text NOT NULL CHECK (btrim(source_name) <> ''),
  source_url text NOT NULL CHECK (source_url ~ '^https://[^[:space:]]+$'),
  checked_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'rascunho' CHECK (status IN ('rascunho','publicado','arquivado')),
  featured boolean NOT NULL DEFAULT false,
  created_by text NOT NULL DEFAULT 'admin',
  updated_by text NOT NULL DEFAULT 'admin',
  external_id text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz
);
CREATE INDEX central_items_status_deadline_idx ON public.central_items (status, deadline);
CREATE INDEX central_items_source_url_idx ON public.central_items (source_url);
CREATE INDEX central_items_created_at_idx ON public.central_items (created_at DESC, id);

GRANT SELECT (id, title, slug, category, summary, city, state, deadline, source_published_on, source_name, source_url, checked_at, status, featured, published_at) ON public.central_items TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.central_items TO authenticated;
GRANT ALL ON public.central_items TO service_role;
ALTER TABLE public.central_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Visitors read published central items" ON public.central_items FOR SELECT TO anon
  USING (status = 'publicado' AND (deadline IS NULL OR deadline >= now()));
CREATE POLICY "Users read published, master reads all central items" ON public.central_items FOR SELECT TO authenticated
  USING ((status = 'publicado' AND (deadline IS NULL OR deadline >= now())) OR (select public.has_role((select auth.uid()), 'master')));
CREATE POLICY "Master creates central items" ON public.central_items FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'master')));
CREATE POLICY "Master updates central items" ON public.central_items FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'master'))) WITH CHECK ((select public.has_role((select auth.uid()), 'master')));
CREATE POLICY "Master deletes central items" ON public.central_items FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'master')));

CREATE FUNCTION public.central_items_touch() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  IF NEW.status = 'publicado' AND NEW.published_at IS NULL THEN NEW.published_at := now(); END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER central_items_touch BEFORE INSERT OR UPDATE ON public.central_items
  FOR EACH ROW EXECUTE FUNCTION public.central_items_touch();

CREATE TABLE public.central_api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label text NOT NULL CHECK (btrim(label) <> ''),
  key_hash text NOT NULL UNIQUE,
  key_prefix text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);
GRANT SELECT (id, label, key_prefix, created_at, last_used_at, revoked_at) ON public.central_api_keys TO authenticated;
GRANT UPDATE (revoked_at) ON public.central_api_keys TO authenticated;
GRANT ALL ON public.central_api_keys TO service_role;
ALTER TABLE public.central_api_keys ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Master reads central api keys" ON public.central_api_keys FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'master')));
CREATE POLICY "Master revokes central api keys" ON public.central_api_keys FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'master'))) WITH CHECK ((select public.has_role((select auth.uid()), 'master')));

CREATE TABLE public.central_api_calls (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  key_id uuid NOT NULL REFERENCES public.central_api_keys(id) ON DELETE CASCADE,
  method text NOT NULL,
  path text NOT NULL,
  status integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX central_api_calls_key_created_idx ON public.central_api_calls (key_id, created_at DESC);
GRANT SELECT ON public.central_api_calls TO authenticated;
GRANT ALL ON public.central_api_calls TO service_role;
ALTER TABLE public.central_api_calls ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Master reads central api calls" ON public.central_api_calls FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'master')));
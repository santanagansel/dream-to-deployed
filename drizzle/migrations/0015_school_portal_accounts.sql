CREATE TABLE public.school_accounts (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  school_id uuid NOT NULL UNIQUE REFERENCES public.schools(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL,
  email text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.school_accounts TO authenticated;
GRANT ALL ON public.school_accounts TO service_role;
ALTER TABLE public.school_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant reads school accounts" ON public.school_accounts FOR SELECT TO authenticated
  USING (owner_id = public.tenant_id() OR user_id = auth.uid() OR public.has_role(auth.uid(), 'master'));
CREATE INDEX school_accounts_owner_idx ON public.school_accounts(owner_id);
CREATE TABLE public.school_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT public.tenant_id(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  price numeric(12,2) NOT NULL DEFAULT 0,
  contracted_qty numeric(12,3) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, product_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.school_products TO authenticated;
GRANT ALL ON public.school_products TO service_role;
ALTER TABLE public.school_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant school_products" ON public.school_products FOR ALL TO authenticated
  USING (user_id = public.tenant_id()) WITH CHECK (user_id = public.tenant_id());
CREATE INDEX school_products_school_idx ON public.school_products(school_id);
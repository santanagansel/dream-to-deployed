CREATE TABLE public.product_categories (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL DEFAULT public.tenant_id(),
 name text NOT NULL CHECK (length(trim(name)) > 0),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (user_id, name),
 UNIQUE (user_id, id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_categories TO authenticated;
GRANT ALL ON public.product_categories TO service_role;
ALTER TABLE public.product_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant product categories" ON public.product_categories FOR ALL TO authenticated USING (user_id = public.tenant_id()) WITH CHECK (user_id = public.tenant_id());
ALTER TABLE public.products ADD COLUMN category_id uuid;
INSERT INTO public.product_categories (user_id, name)
 SELECT DISTINCT p.user_id, g.name FROM public.products p JOIN public.groups g ON g.id = p.group_id WHERE length(trim(g.name)) > 0
 ON CONFLICT (user_id, name) DO NOTHING;
UPDATE public.products p SET category_id = c.id FROM public.groups g, public.product_categories c WHERE p.group_id = g.id AND c.user_id = p.user_id AND c.name = g.name;
ALTER TABLE public.products ADD CONSTRAINT products_category_tenant_fkey FOREIGN KEY (user_id, category_id) REFERENCES public.product_categories(user_id, id) ON DELETE RESTRICT;
COMMENT ON COLUMN public.products.group_id IS 'DEPRECATED: replaced by category_id for product classification. Groups now classify schools only.';
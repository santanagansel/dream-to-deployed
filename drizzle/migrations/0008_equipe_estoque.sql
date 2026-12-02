CREATE TABLE public.team_members (
  member_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX team_members_owner_idx ON public.team_members(owner_id);
GRANT SELECT ON public.team_members TO authenticated;
GRANT ALL ON public.team_members TO service_role;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Team read" ON public.team_members FOR SELECT TO authenticated USING (owner_id = auth.uid() OR member_id = auth.uid());

CREATE FUNCTION public.tenant_id() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce((SELECT owner_id FROM public.team_members WHERE member_id = auth.uid()), auth.uid())
$$;
REVOKE EXECUTE ON FUNCTION public.tenant_id() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.tenant_id() TO authenticated, service_role;

-- Owner's access state for the signed-in user (members inherit it).
CREATE FUNCTION public.tenant_access() RETURNS TABLE(is_member boolean, status public.access_status, expires_at date, owner_name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT (t.member_id IS NOT NULL), p.status, p.expires_at, coalesce(nullif(p.company,''), p.full_name)
  FROM public.profiles p LEFT JOIN public.team_members t ON t.member_id = auth.uid()
  WHERE p.id = coalesce(t.owner_id, auth.uid())
$$;
REVOKE EXECUTE ON FUNCTION public.tenant_access() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.tenant_access() TO authenticated, service_role;

-- Owner sees its team members' profiles.
CREATE POLICY "Owner reads team profiles" ON public.profiles FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.team_members t WHERE t.member_id = profiles.id AND t.owner_id = auth.uid()));

DO $$
DECLARE t text; pol text;
BEGIN
  FOR t, pol IN SELECT * FROM (VALUES ('groups','Own groups'),('products','Own products'),('schools','Own schools'),('deliveries','Own deliveries'),('delivery_items','Own delivery items'),('brand_settings','Own brand'),('invoices','Own invoices'),('cash_entries','Own cash entries')) v LOOP
    EXECUTE format('DROP POLICY %I ON public.%I', pol, t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (user_id = public.tenant_id()) WITH CHECK (user_id = public.tenant_id())', 'Tenant '||t, t);
    EXECUTE format('ALTER TABLE public.%I ALTER COLUMN user_id SET DEFAULT public.tenant_id()', t);
  END LOOP;
END $$;

DROP POLICY "Own logos read" ON storage.objects;
DROP POLICY "Own logos insert" ON storage.objects;
DROP POLICY "Own logos update" ON storage.objects;
DROP POLICY "Own logos delete" ON storage.objects;
CREATE POLICY "Tenant logos read" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'logos' AND (storage.foldername(name))[1] = public.tenant_id()::text);
CREATE POLICY "Tenant logos insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'logos' AND (storage.foldername(name))[1] = public.tenant_id()::text);
CREATE POLICY "Tenant logos update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'logos' AND (storage.foldername(name))[1] = public.tenant_id()::text);
CREATE POLICY "Tenant logos delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'logos' AND (storage.foldername(name))[1] = public.tenant_id()::text);

-- Estoque
ALTER TABLE public.products ADD COLUMN stock numeric(12,3) NOT NULL DEFAULT 0;

CREATE TABLE public.stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT public.tenant_id(),
  product_id uuid REFERENCES public.products(id) ON DELETE CASCADE,
  product_name text NOT NULL DEFAULT '',
  unit text NOT NULL DEFAULT 'KG',
  kind text NOT NULL CHECK (kind IN ('entrada','saida')),
  quantity numeric(12,3) NOT NULL CHECK (quantity > 0),
  description text NOT NULL DEFAULT '',
  created_by uuid DEFAULT auth.uid(),
  created_by_name text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX stock_movements_user_date_idx ON public.stock_movements(user_id, created_at);
CREATE INDEX stock_movements_product_idx ON public.stock_movements(product_id);
GRANT SELECT, INSERT ON public.stock_movements TO authenticated;
GRANT ALL ON public.stock_movements TO service_role;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant stock movements read" ON public.stock_movements FOR SELECT TO authenticated USING (user_id = public.tenant_id());
CREATE POLICY "Tenant stock movements insert" ON public.stock_movements FOR INSERT TO authenticated WITH CHECK (user_id = public.tenant_id());

CREATE FUNCTION public.move_stock(_product_id uuid, _kind text, _quantity numeric, _description text)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE _p products; _who text;
BEGIN
  IF _quantity IS NULL OR _quantity <= 0 THEN RAISE EXCEPTION 'Quantidade inválida'; END IF;
  UPDATE products SET stock = stock + CASE WHEN _kind = 'entrada' THEN _quantity ELSE -_quantity END
  WHERE id = _product_id RETURNING * INTO _p;
  IF NOT FOUND THEN RAISE EXCEPTION 'Produto não encontrado'; END IF;
  SELECT coalesce(nullif(full_name,''), email) INTO _who FROM profiles WHERE id = auth.uid();
  INSERT INTO stock_movements (product_id, product_name, unit, kind, quantity, description, created_by_name)
  VALUES (_p.id, _p.name, _p.unit, _kind, _quantity, coalesce(nullif(_description,''), CASE WHEN _kind='entrada' THEN 'Entrada manual (Colheita)' ELSE 'Saída manual' END), coalesce(_who,''));
END $$;
REVOKE EXECUTE ON FUNCTION public.move_stock(uuid, text, numeric, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.move_stock(uuid, text, numeric, text) TO authenticated, service_role;

CREATE FUNCTION public.delivery_item_stock() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE _no bigint; _who text;
BEGIN
  SELECT coalesce(nullif(full_name,''), email) INTO _who FROM profiles WHERE id = auth.uid();
  IF TG_OP = 'INSERT' THEN
    IF NEW.product_id IS NOT NULL AND NEW.quantity > 0 THEN
      UPDATE products SET stock = stock - NEW.quantity WHERE id = NEW.product_id;
      SELECT order_number INTO _no FROM deliveries WHERE id = NEW.delivery_id;
      INSERT INTO stock_movements (user_id, product_id, product_name, unit, kind, quantity, description, created_by_name)
      VALUES (NEW.user_id, NEW.product_id, NEW.product_name, NEW.unit, 'saida', NEW.quantity, 'Entrega #' || lpad(coalesce(_no,0)::text, 5, '0'), coalesce(_who,''));
    END IF;
    RETURN NEW;
  ELSE
    IF OLD.product_id IS NOT NULL AND OLD.quantity > 0 AND EXISTS (SELECT 1 FROM products WHERE id = OLD.product_id) THEN
      UPDATE products SET stock = stock + OLD.quantity WHERE id = OLD.product_id;
      INSERT INTO stock_movements (user_id, product_id, product_name, unit, kind, quantity, description, created_by_name)
      VALUES (OLD.user_id, OLD.product_id, OLD.product_name, OLD.unit, 'entrada', OLD.quantity, 'Estorno de entrega excluída', coalesce(_who,''));
    END IF;
    RETURN OLD;
  END IF;
END $$;
CREATE TRIGGER delivery_items_stock AFTER INSERT OR DELETE ON public.delivery_items FOR EACH ROW EXECUTE FUNCTION public.delivery_item_stock();
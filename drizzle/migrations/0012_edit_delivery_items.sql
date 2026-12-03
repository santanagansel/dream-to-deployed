CREATE FUNCTION public.guard_delivery_item_edit() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE _delivery uuid; _commercial boolean;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    _commercial := ROW(NEW.delivery_id,NEW.product_id,NEW.product_name,NEW.quantity,NEW.unit_price,NEW.subtotal,NEW.unit,NEW.user_id) IS DISTINCT FROM ROW(OLD.delivery_id,OLD.product_id,OLD.product_name,OLD.quantity,OLD.unit_price,OLD.subtotal,OLD.unit,OLD.user_id);
    IF NOT _commercial THEN RETURN NEW; END IF;
    IF NEW.delivery_id <> OLD.delivery_id OR NEW.user_id <> OLD.user_id THEN RAISE EXCEPTION 'Não é permitido transferir produtos de uma entrega.'; END IF;
  END IF;
  _delivery := CASE WHEN TG_OP = 'DELETE' THEN OLD.delivery_id ELSE NEW.delivery_id END;
  PERFORM 1 FROM deliveries WHERE id = _delivery FOR UPDATE;
  IF EXISTS (SELECT 1 FROM delivery_items WHERE delivery_id = _delivery AND invoice_id IS NOT NULL) THEN RAISE EXCEPTION 'Não é permitido editar uma entrega já faturada.'; END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER delivery_items_guard_edit BEFORE INSERT OR UPDATE OR DELETE ON public.delivery_items FOR EACH ROW EXECUTE FUNCTION public.guard_delivery_item_edit();

CREATE FUNCTION public.guard_delivery_header_edit() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
  IF ROW(NEW.delivery_date,NEW.group_id,NEW.school_id,NEW.school_name,NEW.total,NEW.order_number,NEW.user_id) IS DISTINCT FROM ROW(OLD.delivery_date,OLD.group_id,OLD.school_id,OLD.school_name,OLD.total,OLD.order_number,OLD.user_id)
    AND EXISTS (SELECT 1 FROM delivery_items WHERE delivery_id = OLD.id AND invoice_id IS NOT NULL) THEN RAISE EXCEPTION 'Não é permitido editar uma entrega já faturada.'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER deliveries_guard_edit BEFORE UPDATE ON public.deliveries FOR EACH ROW EXECUTE FUNCTION public.guard_delivery_header_edit();

CREATE FUNCTION public.delivery_item_stock_update() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE _delta numeric; _no bigint; _who text;
BEGIN
  IF NEW.product_id IS DISTINCT FROM OLD.product_id THEN RAISE EXCEPTION 'Não é permitido substituir o produto de uma entrega.'; END IF;
  _delta := NEW.quantity - OLD.quantity;
  IF _delta <> 0 AND NEW.product_id IS NOT NULL THEN
    UPDATE products SET stock = stock - _delta WHERE id = NEW.product_id;
    SELECT order_number INTO _no FROM deliveries WHERE id = NEW.delivery_id;
    SELECT coalesce(nullif(full_name,''),email) INTO _who FROM profiles WHERE id = auth.uid();
    INSERT INTO stock_movements(user_id,product_id,product_name,unit,kind,quantity,description,created_by_name)
    VALUES(NEW.user_id,NEW.product_id,NEW.product_name,NEW.unit,CASE WHEN _delta > 0 THEN 'saida' ELSE 'entrada' END,abs(_delta),'Ajuste da entrega #' || lpad(coalesce(_no,0)::text,5,'0'),coalesce(_who,''));
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER delivery_items_stock_update AFTER UPDATE OF quantity,product_id ON public.delivery_items FOR EACH ROW EXECUTE FUNCTION public.delivery_item_stock_update();

CREATE FUNCTION public.edit_delivery(_delivery_id uuid, _items jsonb, _expected jsonb) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE _current jsonb; _count int;
BEGIN
  PERFORM 1 FROM deliveries WHERE id = _delivery_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Entrega não encontrada ou sem permissão.'; END IF;
  PERFORM 1 FROM delivery_items WHERE delivery_id = _delivery_id ORDER BY id FOR UPDATE;
  IF EXISTS (SELECT 1 FROM delivery_items WHERE delivery_id = _delivery_id AND invoice_id IS NOT NULL) THEN RAISE EXCEPTION 'Não é permitido editar uma entrega já faturada.'; END IF;
  SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'quantity',quantity,'unit_price',unit_price) ORDER BY id),'[]'::jsonb) INTO _current FROM delivery_items WHERE delivery_id = _delivery_id;
  IF jsonb_typeof(_expected) IS DISTINCT FROM 'array' OR _current IS DISTINCT FROM (SELECT jsonb_agg(jsonb_build_object('id',x.id,'quantity',x.quantity,'unit_price',x.unit_price) ORDER BY x.id) FROM jsonb_to_recordset(_expected) AS x(id uuid,quantity numeric,unit_price numeric)) THEN RAISE EXCEPTION 'A entrega foi alterada. Feche e abra novamente antes de editar.'; END IF;
  IF jsonb_typeof(_items) IS DISTINCT FROM 'array' OR jsonb_array_length(_items) = 0 THEN RAISE EXCEPTION 'Mantenha pelo menos um produto na entrega.'; END IF;
  IF EXISTS (SELECT 1 FROM jsonb_to_recordset(_items) AS x(id uuid,quantity numeric) WHERE x.id IS NULL OR x.quantity IS NULL OR x.quantity <= 0 OR x.quantity::text IN ('NaN','Infinity','-Infinity') OR x.quantity <> round(x.quantity,3)) THEN RAISE EXCEPTION 'Informe quantidades positivas com até três casas decimais.'; END IF;
  SELECT count(DISTINCT x.id) INTO _count FROM jsonb_to_recordset(_items) AS x(id uuid,quantity numeric) JOIN delivery_items i ON i.id=x.id AND i.delivery_id=_delivery_id;
  IF _count <> jsonb_array_length(_items) THEN RAISE EXCEPTION 'Produtos inválidos para esta entrega.'; END IF;
  DELETE FROM delivery_items WHERE delivery_id=_delivery_id AND id NOT IN (SELECT x.id FROM jsonb_to_recordset(_items) AS x(id uuid,quantity numeric));
  UPDATE delivery_items i SET quantity=x.quantity,subtotal=round(x.quantity*i.unit_price,2) FROM jsonb_to_recordset(_items) AS x(id uuid,quantity numeric) WHERE i.id=x.id AND i.delivery_id=_delivery_id;
  UPDATE deliveries SET total=(SELECT coalesce(sum(subtotal),0) FROM delivery_items WHERE delivery_id=_delivery_id) WHERE id=_delivery_id;
END $$;
REVOKE ALL ON FUNCTION public.edit_delivery(uuid,jsonb,jsonb) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.edit_delivery(uuid,jsonb,jsonb) TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.create_invoice_items(_school_id uuid, _item_ids uuid[], _start date, _end date) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE _id uuid; _total numeric; _n int;
BEGIN
  PERFORM 1 FROM deliveries WHERE id IN (SELECT delivery_id FROM delivery_items WHERE id=ANY(_item_ids)) ORDER BY id FOR UPDATE;
  PERFORM 1 FROM delivery_items WHERE id=ANY(_item_ids) ORDER BY id FOR UPDATE;
  SELECT count(*),coalesce(sum(i.subtotal),0) INTO _n,_total FROM delivery_items i JOIN deliveries d ON d.id=i.delivery_id WHERE i.id=ANY(_item_ids) AND d.school_id=_school_id AND i.invoice_id IS NULL;
  IF _n=0 OR _n<>coalesce(array_length(_item_ids,1),0) THEN RAISE EXCEPTION 'Produtos inválidos ou já faturados'; END IF;
  INSERT INTO invoices(school_id,school_name,period_start,period_end,total) VALUES(_school_id,coalesce((SELECT name FROM schools WHERE id=_school_id),''),_start,_end,_total) RETURNING id INTO _id;
  UPDATE delivery_items SET invoice_id=_id WHERE id=ANY(_item_ids);
  RETURN _id;
END $$;
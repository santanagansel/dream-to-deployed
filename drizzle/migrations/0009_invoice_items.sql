ALTER TABLE public.delivery_items ADD COLUMN IF NOT EXISTS invoice_id uuid REFERENCES public.invoices(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS delivery_items_invoice_idx ON public.delivery_items(invoice_id);
UPDATE public.delivery_items i SET invoice_id = d.invoice_id FROM public.deliveries d WHERE d.id = i.delivery_id AND d.invoice_id IS NOT NULL AND i.invoice_id IS NULL;
COMMENT ON COLUMN public.deliveries.invoice_id IS 'DEPRECATED: replaced by delivery_items.invoice_id';

CREATE OR REPLACE FUNCTION public.block_invoiced_delete() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF TG_TABLE_NAME = 'deliveries' THEN
    IF EXISTS (SELECT 1 FROM delivery_items WHERE delivery_id = OLD.id AND invoice_id IS NOT NULL) THEN
      RAISE EXCEPTION 'Não é possível excluir uma entrega vinculada a uma fatura gerada.';
    END IF;
  ELSIF OLD.invoice_id IS NOT NULL THEN
    RAISE EXCEPTION 'Não é possível excluir um produto vinculado a uma fatura gerada.';
  END IF;
  RETURN OLD;
END $$;
DROP TRIGGER IF EXISTS deliveries_block_invoiced ON public.deliveries;
CREATE TRIGGER deliveries_block_invoiced BEFORE DELETE ON public.deliveries FOR EACH ROW EXECUTE FUNCTION public.block_invoiced_delete();
DROP TRIGGER IF EXISTS delivery_items_block_invoiced ON public.delivery_items;
CREATE TRIGGER delivery_items_block_invoiced BEFORE DELETE ON public.delivery_items FOR EACH ROW EXECUTE FUNCTION public.block_invoiced_delete();

CREATE OR REPLACE FUNCTION public.create_invoice_items(_school_id uuid, _item_ids uuid[], _start date, _end date) RETURNS uuid
LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE _id uuid; _total numeric; _n int;
BEGIN
  SELECT count(*), coalesce(sum(i.subtotal),0) INTO _n, _total
  FROM delivery_items i JOIN deliveries d ON d.id = i.delivery_id
  WHERE i.id = ANY(_item_ids) AND d.school_id = _school_id AND i.invoice_id IS NULL;
  IF _n = 0 OR _n <> coalesce(array_length(_item_ids,1),0) THEN
    RAISE EXCEPTION 'Produtos inválidos ou já faturados';
  END IF;
  INSERT INTO invoices (school_id, school_name, period_start, period_end, total)
  VALUES (_school_id, coalesce((SELECT name FROM schools WHERE id = _school_id), ''), _start, _end, _total)
  RETURNING id INTO _id;
  UPDATE delivery_items SET invoice_id = _id WHERE id = ANY(_item_ids);
  RETURN _id;
END $$;

CREATE OR REPLACE FUNCTION public.remove_invoice_items(_invoice_id uuid, _item_ids uuid[]) RETURNS void
LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE _left int;
BEGIN
  PERFORM 1 FROM invoices WHERE id = _invoice_id AND status = 'pendente' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Só é possível editar faturas pendentes'; END IF;
  SELECT count(*) INTO _left FROM delivery_items WHERE invoice_id = _invoice_id AND NOT (id = ANY(_item_ids));
  IF _left = 0 THEN RAISE EXCEPTION 'A fatura precisa manter pelo menos um produto'; END IF;
  UPDATE delivery_items SET invoice_id = NULL WHERE invoice_id = _invoice_id AND id = ANY(_item_ids);
  UPDATE invoices SET total = (SELECT coalesce(sum(subtotal),0) FROM delivery_items WHERE invoice_id = _invoice_id) WHERE id = _invoice_id;
  UPDATE deliveries SET invoice_id = NULL WHERE invoice_id = _invoice_id;
END $$;

CREATE OR REPLACE FUNCTION public.create_invoice(_school_id uuid, _delivery_ids uuid[], _start date, _end date) RETURNS uuid
LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE _ids uuid[];
BEGIN
  SELECT array_agg(i.id) INTO _ids FROM delivery_items i WHERE i.delivery_id = ANY(_delivery_ids) AND i.invoice_id IS NULL;
  RETURN public.create_invoice_items(_school_id, coalesce(_ids, '{}'), _start, _end);
END $$;

GRANT EXECUTE ON FUNCTION public.create_invoice_items(uuid, uuid[], date, date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.remove_invoice_items(uuid, uuid[]) TO authenticated;
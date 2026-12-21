ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS fiscal_note_number text;
CREATE OR REPLACE FUNCTION public.pay_invoice_with_note(_invoice_id uuid, _paid_at date, _method text, _fiscal_note_number text) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE _note text := nullif(btrim(_fiscal_note_number), '');
BEGIN
 IF length(_note) > 80 THEN RAISE EXCEPTION 'Número da nota fiscal deve ter até 80 caracteres'; END IF;
 PERFORM public.pay_invoice(_invoice_id, _paid_at, _method);
 UPDATE public.invoices SET fiscal_note_number = _note WHERE id = _invoice_id;
 IF _note IS NOT NULL THEN
 UPDATE public.cash_entries SET description = description || ' · Nota Fiscal: ' || _note WHERE invoice_id = _invoice_id;
 END IF;
END; $$;
REVOKE ALL ON FUNCTION public.pay_invoice_with_note(uuid,date,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.pay_invoice_with_note(uuid,date,text,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.clear_invoice_fiscal_note() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
 IF NEW.status = 'pendente' THEN NEW.fiscal_note_number := NULL; END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER clear_invoice_fiscal_note BEFORE UPDATE OF status ON public.invoices FOR EACH ROW EXECUTE FUNCTION public.clear_invoice_fiscal_note();
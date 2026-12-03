CREATE OR REPLACE FUNCTION public.block_paid_invoice_delete()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF OLD.status = 'pago' THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'Não é permitido excluir uma fatura já recebida.';
  END IF;
  RETURN OLD;
END;
$$;
CREATE TRIGGER invoices_block_paid_delete
BEFORE DELETE ON public.invoices
FOR EACH ROW EXECUTE FUNCTION public.block_paid_invoice_delete();
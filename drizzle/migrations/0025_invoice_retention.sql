ALTER TABLE public.invoices ADD COLUMN retention_mode text, ADD COLUMN retention_value numeric, ADD COLUMN retention_amount numeric NOT NULL DEFAULT 0;
ALTER TABLE public.invoices ADD CONSTRAINT invoice_retention_valid CHECK (retention_amount >= 0 AND (retention_amount = 0 OR retention_amount < total) AND retention_amount::text NOT IN ('NaN','Infinity','-Infinity') AND (retention_mode IS NULL OR retention_mode IN ('percent','amount')));
CREATE FUNCTION public.pay_invoice_with_retention(_invoice_id uuid,_paid_at date,_method text,_fiscal_note_number text,_account_id uuid,_retention_mode text,_retention_value numeric) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE inv public.invoices; deduction numeric; value numeric := coalesce(_retention_value,0);
BEGIN
 SELECT * INTO inv FROM public.invoices WHERE id=_invoice_id AND status='pendente' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Fatura não encontrada ou já paga'; END IF;
 IF _retention_mode IS NULL OR _retention_mode NOT IN ('percent','amount') OR value < 0 OR value::text IN ('NaN','Infinity','-Infinity') THEN RAISE EXCEPTION 'Retenção inválida'; END IF;
 IF _retention_mode='percent' AND value>=100 THEN RAISE EXCEPTION 'Percentual deve ser menor que 100'; END IF;
 deduction := round(CASE WHEN _retention_mode='percent' THEN inv.total * value / 100 ELSE value END,2);
 IF deduction>0 AND deduction>=inv.total THEN RAISE EXCEPTION 'Retenção deve ser menor que a fatura'; END IF;
 PERFORM public.pay_invoice_in_account(_invoice_id,_paid_at,_method,_fiscal_note_number,_account_id);
 UPDATE public.invoices SET retention_mode=_retention_mode,retention_value=value,retention_amount=deduction WHERE id=_invoice_id;
 IF deduction>0 THEN
 INSERT INTO public.cash_entries(invoice_id,kind,amount,entry_date,method,category,description,account_id)
 VALUES (_invoice_id,'saida',deduction,_paid_at,_method,'Impostos','Imposto retido · Fatura #'||lpad(inv.invoice_number::text,6,'0')||' - '||inv.school_name||CASE WHEN nullif(btrim(_fiscal_note_number),'') IS NULL THEN '' ELSE ' · Nota Fiscal: '||btrim(_fiscal_note_number) END,_account_id);
 END IF;
END $$;
REVOKE ALL ON FUNCTION public.pay_invoice_with_retention(uuid,date,text,text,uuid,text,numeric) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.pay_invoice_with_retention(uuid,date,text,text,uuid,text,numeric) TO authenticated,service_role;
CREATE FUNCTION public.clear_invoice_retention() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
BEGIN
 IF NEW.status='pendente' THEN NEW.retention_mode:=NULL; NEW.retention_value:=NULL; NEW.retention_amount:=0; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER clear_invoice_retention BEFORE UPDATE OF status ON public.invoices FOR EACH ROW EXECUTE FUNCTION public.clear_invoice_retention();
NOTIFY pgrst,'reload schema';
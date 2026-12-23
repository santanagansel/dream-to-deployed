CREATE TABLE public.financial_accounts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL DEFAULT public.tenant_id(), name text NOT NULL, kind text NOT NULL CHECK(kind IN ('cash','bank')), bank text NOT NULL DEFAULT '', opening_balance numeric(14,2) NOT NULL DEFAULT 0, opening_date date NOT NULL DEFAULT CURRENT_DATE, is_default boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(id,user_id)
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.financial_accounts TO authenticated;
GRANT ALL ON public.financial_accounts TO service_role;
ALTER TABLE public.financial_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_accounts ON public.financial_accounts FOR ALL TO authenticated USING(user_id=(select public.tenant_id())) WITH CHECK(user_id=(select public.tenant_id()));
CREATE INDEX accounts_owner ON public.financial_accounts(user_id,created_at);
CREATE UNIQUE INDEX accounts_default ON public.financial_accounts(user_id) WHERE is_default;
ALTER TABLE public.cash_entries ADD COLUMN account_id uuid;
ALTER TABLE public.cash_entries ADD CONSTRAINT cash_account_owner FOREIGN KEY(account_id,user_id) REFERENCES public.financial_accounts(id,user_id);
CREATE INDEX cash_account_date ON public.cash_entries(account_id,entry_date,id);
CREATE TABLE public.account_transfers (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL DEFAULT public.tenant_id(), source_id uuid NOT NULL, destination_id uuid NOT NULL, amount numeric(14,2) NOT NULL CHECK(amount>0), transfer_date date NOT NULL, description text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now(), CHECK(source_id<>destination_id), FOREIGN KEY(source_id,user_id) REFERENCES public.financial_accounts(id,user_id), FOREIGN KEY(destination_id,user_id) REFERENCES public.financial_accounts(id,user_id)
);
GRANT SELECT,INSERT,DELETE ON public.account_transfers TO authenticated;
GRANT ALL ON public.account_transfers TO service_role;
ALTER TABLE public.account_transfers ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_transfers ON public.account_transfers FOR ALL TO authenticated USING(user_id=(select public.tenant_id())) WITH CHECK(user_id=(select public.tenant_id()));
CREATE INDEX transfers_owner ON public.account_transfers(user_id,transfer_date,id);
CREATE INDEX transfers_source ON public.account_transfers(source_id,transfer_date);
CREATE INDEX transfers_destination ON public.account_transfers(destination_id,transfer_date);
CREATE FUNCTION public.validate_account_movement() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE a financial_accounts; b financial_accounts;
BEGIN
 IF TG_TABLE_NAME='cash_entries' THEN
  IF NEW.account_id IS NULL THEN RETURN NEW; END IF;
  SELECT * INTO a FROM financial_accounts WHERE id=NEW.account_id AND user_id=NEW.user_id FOR SHARE;
  IF NOT FOUND OR NEW.entry_date<a.opening_date THEN RAISE EXCEPTION 'Conta inválida ou data anterior ao saldo inicial'; END IF;
 ELSE
  PERFORM id FROM financial_accounts WHERE id IN (NEW.source_id,NEW.destination_id) AND user_id=NEW.user_id ORDER BY id FOR SHARE;
  SELECT * INTO a FROM financial_accounts WHERE id=NEW.source_id AND user_id=NEW.user_id;
  SELECT * INTO b FROM financial_accounts WHERE id=NEW.destination_id AND user_id=NEW.user_id;
  IF a.id IS NULL OR b.id IS NULL OR NEW.transfer_date<a.opening_date OR NEW.transfer_date<b.opening_date THEN RAISE EXCEPTION 'Contas inválidas ou data anterior ao saldo inicial'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER validate_cash_account BEFORE INSERT OR UPDATE ON public.cash_entries FOR EACH ROW EXECUTE FUNCTION public.validate_account_movement();
CREATE TRIGGER validate_transfer_accounts BEFORE INSERT ON public.account_transfers FOR EACH ROW EXECUTE FUNCTION public.validate_account_movement();
CREATE FUNCTION public.guard_account_opening() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF btrim(NEW.name)='' THEN RAISE EXCEPTION 'Informe o nome da conta'; END IF;
 IF TG_OP='UPDATE' AND (NEW.opening_balance<>OLD.opening_balance OR NEW.opening_date<>OLD.opening_date) AND (EXISTS(SELECT 1 FROM cash_entries WHERE account_id=OLD.id) OR EXISTS(SELECT 1 FROM account_transfers WHERE source_id=OLD.id OR destination_id=OLD.id)) THEN RAISE EXCEPTION 'Saldo inicial não pode mudar após movimentações'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_account_opening BEFORE INSERT OR UPDATE ON public.financial_accounts FOR EACH ROW EXECUTE FUNCTION public.guard_account_opening();
CREATE FUNCTION public.save_financial_account(_id uuid,_name text,_kind text,_bank text,_opening_balance numeric,_opening_date date,_is_default boolean) RETURNS uuid LANGUAGE plpgsql SET search_path=public AS $$
DECLARE result uuid; tenant uuid:=public.tenant_id();
BEGIN
 IF tenant IS NULL THEN RAISE EXCEPTION 'Não autorizado'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(tenant::text,0));
 IF _is_default THEN UPDATE financial_accounts SET is_default=false WHERE user_id=tenant AND is_default; END IF;
 IF _id IS NULL THEN INSERT INTO financial_accounts(name,kind,bank,opening_balance,opening_date,is_default) VALUES(btrim(_name),_kind,btrim(_bank),_opening_balance,_opening_date,_is_default) RETURNING id INTO result;
 ELSE UPDATE financial_accounts SET name=btrim(_name),kind=_kind,bank=btrim(_bank),opening_balance=_opening_balance,opening_date=_opening_date,is_default=_is_default WHERE id=_id RETURNING id INTO result;
 IF NOT FOUND THEN RAISE EXCEPTION 'Conta não encontrada'; END IF; END IF;
 RETURN result;
END $$;
CREATE FUNCTION public.account_balances(_until date) RETURNS TABLE(id uuid,balance numeric) LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public AS $$
 SELECT a.id, a.opening_balance + coalesce((SELECT sum(CASE WHEN c.kind='entrada' THEN c.amount ELSE -c.amount END) FROM cash_entries c WHERE c.account_id=a.id AND c.entry_date<=_until),0) + coalesce((SELECT sum(CASE WHEN t.destination_id=a.id THEN t.amount ELSE -t.amount END) FROM account_transfers t WHERE (t.source_id=a.id OR t.destination_id=a.id) AND t.transfer_date<=_until),0) FROM financial_accounts a WHERE a.opening_date<=_until;
$$;
CREATE FUNCTION public.account_statement(_account_id uuid,_start date,_end date,_offset integer DEFAULT 0) RETURNS TABLE(id uuid,entry_date date,description text,amount numeric,kind text,transfer boolean) LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public AS $$
 SELECT * FROM (
 SELECT c.id,c.entry_date,c.description,c.amount,c.kind,false AS transfer FROM cash_entries c WHERE c.account_id=_account_id AND c.entry_date BETWEEN _start AND _end
 UNION ALL
 SELECT t.id,t.transfer_date, 'Transferência ' || CASE WHEN t.destination_id=_account_id THEN 'de ' || s.name ELSE 'para ' || d.name END || CASE WHEN t.description='' THEN '' ELSE ' · '||t.description END,t.amount,CASE WHEN t.destination_id=_account_id THEN 'entrada' ELSE 'saida' END,true FROM account_transfers t JOIN financial_accounts s ON s.id=t.source_id JOIN financial_accounts d ON d.id=t.destination_id WHERE (t.source_id=_account_id OR t.destination_id=_account_id) AND t.transfer_date BETWEEN _start AND _end
 ) x ORDER BY entry_date DESC,id LIMIT 50 OFFSET greatest(_offset,0);
$$;
CREATE FUNCTION public.account_month_totals(_account_id uuid,_start date,_end date) RETURNS TABLE(entradas numeric,saidas numeric,transfer_in numeric,transfer_out numeric) LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public AS $$
 SELECT coalesce((SELECT sum(amount) FROM cash_entries WHERE account_id=_account_id AND kind='entrada' AND entry_date BETWEEN _start AND _end),0),coalesce((SELECT sum(amount) FROM cash_entries WHERE account_id=_account_id AND kind='saida' AND entry_date BETWEEN _start AND _end),0),coalesce((SELECT sum(amount) FROM account_transfers WHERE destination_id=_account_id AND transfer_date BETWEEN _start AND _end),0),coalesce((SELECT sum(amount) FROM account_transfers WHERE source_id=_account_id AND transfer_date BETWEEN _start AND _end),0);
$$;
CREATE FUNCTION public.pay_invoice_in_account(_invoice_id uuid,_paid_at date,_method text,_fiscal_note_number text,_account_id uuid) RETURNS void LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF _account_id IS NULL OR NOT EXISTS(SELECT 1 FROM financial_accounts WHERE id=_account_id) THEN RAISE EXCEPTION 'Escolha uma conta'; END IF;
 PERFORM public.pay_invoice_with_note(_invoice_id,_paid_at,_method,_fiscal_note_number);
 UPDATE cash_entries SET account_id=_account_id WHERE invoice_id=_invoice_id;
END $$;
CREATE OR REPLACE FUNCTION public.unpay_invoice(_invoice_id uuid) RETURNS void LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 PERFORM id FROM invoices WHERE id=_invoice_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Fatura não encontrada'; END IF;
 DELETE FROM cash_entries WHERE invoice_id=_invoice_id;
 UPDATE invoices SET status='pendente',paid_at=NULL,payment_method=NULL,fiscal_note_number=NULL WHERE id=_invoice_id;
END $$;
CREATE OR REPLACE FUNCTION public.delete_cash_entry(_entry_id uuid) RETURNS void LANGUAGE plpgsql SET search_path=public AS $$
DECLARE inv uuid;
BEGIN
 SELECT invoice_id INTO inv FROM cash_entries WHERE id=_entry_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Lançamento não encontrado'; END IF;
 IF inv IS NOT NULL THEN PERFORM public.unpay_invoice(inv);
 ELSE DELETE FROM cash_entries WHERE id=_entry_id; IF NOT FOUND THEN RAISE EXCEPTION 'Lançamento não encontrado'; END IF;
 END IF;
END $$;
REVOKE ALL ON FUNCTION public.save_financial_account(uuid,text,text,text,numeric,date,boolean),public.account_balances(date),public.account_statement(uuid,date,date,integer),public.account_month_totals(uuid,date,date),public.pay_invoice_in_account(uuid,date,text,text,uuid),public.unpay_invoice(uuid),public.delete_cash_entry(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_financial_account(uuid,text,text,text,numeric,date,boolean),public.account_balances(date),public.account_statement(uuid,date,date,integer),public.account_month_totals(uuid,date,date),public.pay_invoice_in_account(uuid,date,text,text,uuid),public.unpay_invoice(uuid),public.delete_cash_entry(uuid) TO authenticated,service_role;
NOTIFY pgrst,'reload schema';
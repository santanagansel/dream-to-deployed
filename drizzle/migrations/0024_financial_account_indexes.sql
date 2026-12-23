CREATE INDEX cash_account_owner_idx ON public.cash_entries(account_id,user_id);
CREATE INDEX transfers_source_owner_idx ON public.account_transfers(source_id,user_id);
CREATE INDEX transfers_destination_owner_idx ON public.account_transfers(destination_id,user_id);
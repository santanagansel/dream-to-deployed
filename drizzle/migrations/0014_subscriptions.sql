ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone text NOT NULL DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS monthly_fee numeric NOT NULL DEFAULT 0;
ALTER TABLE public.brand_settings ADD COLUMN IF NOT EXISTS pix_key text NOT NULL DEFAULT '';

CREATE TABLE public.subscription_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount numeric NOT NULL DEFAULT 0,
  paid_at date NOT NULL DEFAULT CURRENT_DATE,
  ref_month text NOT NULL DEFAULT '',
  previous_expires_at date,
  new_expires_at date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subscription_payments TO authenticated;
GRANT ALL ON public.subscription_payments TO service_role;
ALTER TABLE public.subscription_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Master manages subscription payments" ON public.subscription_payments
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'master'))
  WITH CHECK (public.has_role(auth.uid(), 'master'));
CREATE INDEX subscription_payments_customer_idx ON public.subscription_payments(customer_id, paid_at DESC);

CREATE OR REPLACE FUNCTION public.register_subscription_payment(
  _customer_id uuid, _amount numeric, _paid_at date, _ref_month text, _new_expires date)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE _prev date; _id uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'master') THEN RAISE EXCEPTION 'Apenas o master'; END IF;
  IF _amount < 0 THEN RAISE EXCEPTION 'Valor inválido'; END IF;
  SELECT expires_at INTO _prev FROM public.profiles WHERE id = _customer_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Cliente não encontrado'; END IF;
  INSERT INTO public.subscription_payments(customer_id, amount, paid_at, ref_month, previous_expires_at, new_expires_at)
  VALUES (_customer_id, _amount, _paid_at, _ref_month, _prev, _new_expires) RETURNING id INTO _id;
  UPDATE public.profiles SET status = 'approved', expires_at = _new_expires WHERE id = _customer_id;
  RETURN _id;
END $$;
REVOKE EXECUTE ON FUNCTION public.register_subscription_payment(uuid, numeric, date, text, date) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.register_subscription_payment(uuid, numeric, date, text, date) TO authenticated;
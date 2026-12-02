ALTER TABLE public.brand_settings
  ADD COLUMN slogan text NOT NULL DEFAULT '',
  ADD COLUMN company_email text NOT NULL DEFAULT '',
  ADD COLUMN courier_phone text NOT NULL DEFAULT '',
  ADD COLUMN courier_email text NOT NULL DEFAULT '',
  ADD COLUMN whatsapp_enabled boolean NOT NULL DEFAULT false;
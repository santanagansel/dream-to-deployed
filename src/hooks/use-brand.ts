import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type BrandData = { company_name: string; slogan: string; cnpj: string; company_email: string; phone: string; courier_phone: string; courier_email: string; address: string; city: string; whatsapp_enabled: boolean; logo_path: string | null };
export const emptyBrand: BrandData = { company_name: "", slogan: "", cnpj: "", company_email: "", phone: "", courier_phone: "", courier_email: "", address: "", city: "", whatsapp_enabled: false, logo_path: null };

export function useBrand() {
  const [brand, setBrand] = useState<BrandData>(emptyBrand);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    const { data } = await supabase.from("brand_settings").select("company_name,slogan,cnpj,company_email,phone,courier_phone,courier_email,address,city,whatsapp_enabled,logo_path").maybeSingle();
    const b = data ?? emptyBrand;
    setBrand(b);
    if (b.logo_path) {
      const { data: s } = await supabase.storage.from("logos").createSignedUrl(b.logo_path, 3600);
      setLogoUrl(s?.signedUrl ?? null);
    } else setLogoUrl(null);
    setLoading(false);
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  return { brand, logoUrl, loading, reload };
}

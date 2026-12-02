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
      // Embed the logo as a data URL so the print spooler never has to fetch it.
      const { data: blob } = await supabase.storage.from("logos").download(b.logo_path);
      setLogoUrl(blob ? await new Promise<string>((ok) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result)); fr.readAsDataURL(blob); }) : null);
    } else setLogoUrl(null);
    setLoading(false);
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  return { brand, logoUrl, loading, reload };
}

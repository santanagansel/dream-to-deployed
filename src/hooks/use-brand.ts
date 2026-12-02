import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type BrandData = { company_name: string; cnpj: string; address: string; city: string; phone: string; logo_path: string | null };
export const emptyBrand: BrandData = { company_name: "", cnpj: "", address: "", city: "", phone: "", logo_path: null };

export function useBrand() {
  const [brand, setBrand] = useState<BrandData>(emptyBrand);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    const { data } = await supabase.from("brand_settings").select("company_name,cnpj,address,city,phone,logo_path").maybeSingle();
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

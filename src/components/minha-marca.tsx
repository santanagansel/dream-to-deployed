import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ImagePlus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useBrand, type BrandData } from "@/hooks/use-brand";

const fields: [keyof BrandData, string][] = [
  ["company_name", "Nome da empresa"], ["cnpj", "CNPJ"], ["address", "Endereço"], ["city", "Cidade"], ["phone", "Telefone / WhatsApp"],
];

export function MinhaMarca() {
  const { brand, logoUrl, loading, reload } = useBrand();
  const [form, setForm] = useState<BrandData>(brand);
  const [saving, setSaving] = useState(false);
  useEffect(() => setForm(brand), [brand]);

  async function save(next: BrandData) {
    setSaving(true);
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("brand_settings").upsert({ ...next, user_id: u.user!.id, updated_at: new Date().toISOString() });
    setSaving(false);
    if (error) { toast.error("Não foi possível salvar."); return false; }
    return true;
  }

  async function upload(file: File) {
    const { data: u } = await supabase.auth.getUser();
    const path = `${u.user!.id}/logo-${Date.now()}`;
    const { error } = await supabase.storage.from("logos").upload(path, file, { contentType: file.type });
    if (error) { toast.error("Não foi possível enviar a logo (até 5 MB)."); return; }
    if (form.logo_path) await supabase.storage.from("logos").remove([form.logo_path]);
    if (await save({ ...form, logo_path: path })) { toast.success("Logo atualizada."); await reload(); }
  }

  if (loading) return <p className="text-muted-foreground">Carregando…</p>;
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-heading">Minha Marca</h1>
      <p className="text-sm text-muted-foreground">Esses dados e a logo aparecem no comprovante de entrega impresso.</p>
      <section className="grid justify-items-center gap-3 rounded-3xl border bg-card p-5">
        {logoUrl ? <img src={logoUrl} alt="Sua logo" className="h-32 w-auto max-w-full object-contain" />
          : <div className="grid size-32 place-items-center rounded-2xl bg-secondary text-muted-foreground"><ImagePlus className="size-10" /></div>}
        <label className="cursor-pointer rounded-xl border px-4 py-2 font-semibold text-primary">
          {logoUrl ? "Trocar logo" : "Enviar logo"}
          <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ""; }} />
        </label>
      </section>
      <section className="grid gap-3 rounded-3xl border bg-card p-5">
        {fields.map(([k, l]) => (
          <label key={k} className="grid gap-1 text-sm font-semibold text-muted-foreground">{l}
            <Input className="h-12 rounded-xl" value={form[k] ?? ""} onChange={(e) => setForm({ ...form, [k]: e.target.value })} /></label>
        ))}
        <Button disabled={saving} className="h-12 rounded-xl text-base font-bold"
          onClick={() => void save(form).then((ok) => { if (ok) { toast.success("Dados salvos."); void reload(); } })}>Salvar</Button>
      </section>
    </div>
  );
}

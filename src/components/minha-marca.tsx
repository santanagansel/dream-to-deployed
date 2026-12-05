import { resizeLogo } from "@/lib/image-resize";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ImagePlus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useBrand, type BrandData } from "@/hooks/use-brand";

type TextKey = Exclude<keyof BrandData, "whatsapp_enabled" | "logo_path">;
const fields: [TextKey, string][] = [
  ["slogan", "Slogan"], ["cnpj", "CNPJ"], ["company_email", "E-mail da Empresa"], ["phone", "Telefone da Empresa"],
  ["courier_phone", "Telefone do Entregador"], ["courier_email", "E-mail do Entregador"],
];
const inp = "h-12 rounded-xl bg-muted/40";

export function MinhaMarca() {
  const { brand, logoUrl, loading, reload } = useBrand();
  const [form, setForm] = useState<BrandData>(brand);
  const [saving, setSaving] = useState(false);
  useEffect(() => setForm(brand), [brand]);

  async function save(next: BrandData) {
    setSaving(true);
    const { data: tid } = await supabase.rpc("tenant_id");
    const { error } = await supabase.from("brand_settings").upsert({ ...next, user_id: tid!, updated_at: new Date().toISOString() });
    setSaving(false);
    if (error) { toast.error("Não foi possível salvar."); return false; }
    return true;
  }

  async function upload(file: File) {
    const { data: tid } = await supabase.rpc("tenant_id");
    let img: Blob;
    try { img = await resizeLogo(file); } catch { toast.error("Imagem inválida. Use PNG ou JPG."); return; }
    const path = `${tid}/logo-${Date.now()}`;
    const { error } = await supabase.storage.from("logos").upload(path, img, { contentType: img.type || file.type });
    if (error) { toast.error("Não foi possível enviar a logo."); return; }
    const old = form.logo_path;
    if (await save({ ...form, logo_path: path })) {
      if (old) await supabase.storage.from("logos").remove([old]);
      toast.success("Logo atualizada."); await reload();
    } else await supabase.storage.from("logos").remove([path]);
  }

  if (loading) return <p className="text-muted-foreground">Carregando…</p>;
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-heading">Minha Marca</h1>
      <section className="grid gap-4 rounded-3xl border bg-card p-5">
        {logoUrl ? <img src={logoUrl} alt="Sua logo" className="h-28 w-auto max-w-full justify-self-start object-contain" />
          : <div className="grid size-28 place-items-center rounded-2xl bg-secondary text-muted-foreground"><ImagePlus className="size-10" /></div>}
        <label className="grid gap-1 text-sm font-semibold text-muted-foreground">Nome da Empresa
          <Input className={inp} value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} /></label>
        <label className="grid gap-1 text-sm font-semibold text-muted-foreground">Logo (imagem)
          <Input type="file" accept="image/*" className={`${inp} pt-2.5`} onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ""; }} /></label>
        {fields.map(([k, l]) => (
          <label key={k} className="grid gap-1 text-sm font-semibold text-muted-foreground">{l}
            <Input className={inp} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} /></label>
        ))}
        <label className="flex items-center gap-3 rounded-xl bg-secondary p-4 font-semibold text-primary">
          <input type="checkbox" className="size-6 accent-primary" checked={form.whatsapp_enabled}
            onChange={(e) => setForm({ ...form, whatsapp_enabled: e.target.checked })} /> Ativar Integração com WhatsApp
        </label>
        <Button disabled={saving} className="h-14 rounded-2xl text-lg font-bold uppercase"
          onClick={() => void save(form).then((ok) => { if (ok) { toast.success("Dados salvos."); void reload(); } })}>Salvar</Button>
      </section>
    </div>
  );
}

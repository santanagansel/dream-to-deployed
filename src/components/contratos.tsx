import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { deliveredByProduct, remainingQty } from "@/lib/contracts";

type S = { id: string; name: string };
type P = { id: string; name: string; unit: string; sale_price: number };
type Line = { on: boolean; price: string; qty: string };
const num = (v: string) => Number(v.replace(",", ".")) || 0;
const fmt = (n: number) => String(n).replace(".", ",");
const sel = "h-12 w-full rounded-xl border bg-background px-3";

export function Contratos() {
  const [schools, setSchools] = useState<S[]>([]);
  const [products, setProducts] = useState<P[]>([]);
  const [schoolId, setSchoolId] = useState("");
  const [lines, setLines] = useState<Record<string, Line>>({});
  const [delivered, setDelivered] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void Promise.all([
      supabase.from("schools").select("id,name").order("name"),
      supabase.from("products").select("id,name,unit,sale_price").order("name"),
    ]).then(([s, p]) => { setSchools(s.data ?? []); setProducts((p.data ?? []) as P[]); });
  }, []);

  useEffect(() => {
    if (!schoolId) { setLines({}); return; }
    void Promise.all([
      supabase.from("school_products").select("product_id,price,contracted_qty").eq("school_id", schoolId),
      supabase.from("delivery_items").select("product_id,quantity,deliveries!inner(school_id)").eq("deliveries.school_id", schoolId),
    ]).then(([c, d]) => {
      const map: Record<string, Line> = {};
      for (const p of products) map[p.id] = { on: false, price: fmt(Number(p.sale_price)), qty: "" };
      for (const r of c.data ?? []) map[r.product_id] = { on: true, price: fmt(Number(r.price)), qty: Number(r.contracted_qty) ? fmt(Number(r.contracted_qty)) : "" };
      setLines(map);
      setDelivered(deliveredByProduct((d.data ?? []) as { product_id: string | null; quantity: number }[]));
    });
  }, [schoolId, products]);

  const set = (id: string, patch: Partial<Line>) => setLines({ ...lines, [id]: { ...lines[id]!, ...patch } });

  async function save() {
    setSaving(true);
    const on = products.filter((p) => lines[p.id]?.on);
    const off = products.filter((p) => !lines[p.id]?.on).map((p) => p.id);
    const r1 = on.length ? await supabase.from("school_products").upsert(
      on.map((p) => ({ school_id: schoolId, product_id: p.id, price: num(lines[p.id]!.price), contracted_qty: num(lines[p.id]!.qty) })),
      { onConflict: "school_id,product_id" }) : { error: null };
    const r2 = off.length ? await supabase.from("school_products").delete().eq("school_id", schoolId).in("product_id", off) : { error: null };
    setSaving(false);
    if (r1.error || r2.error) { toast.error("Não foi possível salvar o contrato."); return; }
    toast.success("Contrato salvo.");
  }

  return (
    <div className="space-y-4">
      <section className="grid gap-2 rounded-2xl bg-card p-4 shadow-sm">
        <label className="grid gap-1 text-sm font-medium">Escola
          <select className={sel} value={schoolId} onChange={(e) => setSchoolId(e.target.value)}>
            <option value="">Selecione</option>{schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select></label>
        <p className="text-sm text-muted-foreground">Marque os produtos do contrato, o preço e a quantidade contratada. Na Nova Entrega, essa escola só mostrará esses produtos. Escola sem contrato mostra todos.</p>
      </section>
      {schoolId && products.map((p) => {
        const l = lines[p.id]; if (!l) return null;
        const rest = remainingQty(num(l.qty) || null, delivered[p.id] ?? 0);
        return (
          <div key={p.id} className={`grid gap-2 rounded-2xl border bg-card p-3 ${l.on ? "border-primary" : "opacity-70"}`}>
            <label className="flex items-center gap-3 font-semibold">
              <input type="checkbox" className="size-5 accent-primary" checked={l.on} onChange={(e) => set(p.id, { on: e.target.checked })} aria-label={`Contrato ${p.name}`} />
              <span className="min-w-0 truncate">{p.name} ({p.unit})</span>
            </label>
            {l.on && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <label className="grid gap-1 text-xs font-medium">Preço no contrato
                    <Input inputMode="decimal" value={l.price} onChange={(e) => set(p.id, { price: e.target.value })} /></label>
                  <label className="grid gap-1 text-xs font-medium">Qtd contratada ({p.unit})
                    <Input inputMode="decimal" placeholder="Sem limite" value={l.qty} onChange={(e) => set(p.id, { qty: e.target.value })} /></label>
                </div>
                <p className="text-xs text-muted-foreground">Entregue: {fmt(delivered[p.id] ?? 0)} {p.unit}{rest != null && <> · <span className={rest < 0 ? "font-bold text-destructive" : "font-bold text-primary"}>Saldo: {fmt(rest)} {p.unit}</span></>}</p>
              </>
            )}
          </div>
        );
      })}
      {schoolId && <Button disabled={saving} className="h-12 w-full rounded-xl text-base font-bold" onClick={() => void save()}>Salvar contrato</Button>}
    </div>
  );
}

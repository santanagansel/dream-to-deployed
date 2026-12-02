import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ArrowDownCircle, ArrowUpCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { isLowStock } from "@/lib/reports";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type P = { id: string; name: string; unit: string; stock: number };
type M = { id: string; product_name: string; unit: string; kind: string; quantity: number; description: string; created_by_name: string; created_at: string };
const card = "rounded-2xl bg-card p-4 shadow-sm";
const q3 = (n: number) => Number(n).toLocaleString("pt-BR", { maximumFractionDigits: 3 });

export function Estoque() {
  const [rows, setRows] = useState<P[] | null>(null);
  const [moves, setMoves] = useState<M[]>([]);
  const [form, setForm] = useState<{ p: P; kind: "entrada" | "saida"; qty: string; desc: string } | null>(null);
  const load = useCallback(async () => {
    const [{ data }, { data: m }] = await Promise.all([
      supabase.from("products").select("id, name, unit, stock").order("name"),
      supabase.from("stock_movements").select("id, product_name, unit, kind, quantity, description, created_by_name, created_at").order("created_at", { ascending: false }).limit(20),
    ]);
    setRows((data ?? []) as P[]); setMoves((m ?? []) as M[]);
  }, []);
  useEffect(() => { void load(); }, [load]);
  const low = (rows ?? []).filter((r) => isLowStock(r.stock)).length;

  async function save() {
    if (!form) return;
    const qty = Number(form.qty.replace(",", "."));
    if (!(qty > 0)) { toast.error("Informe uma quantidade maior que zero."); return; }
    const { error } = await supabase.rpc("move_stock", { _product_id: form.p.id, _kind: form.kind, _quantity: qty, _description: form.desc.trim() });
    if (error) { toast.error("Não foi possível lançar."); return; }
    toast.success(form.kind === "entrada" ? "Entrada lançada!" : "Saída lançada!");
    setForm(null); void load();
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-heading">Estoque</h1>
      <p className="text-sm text-muted-foreground">Cada entrega dá baixa automática. Lance aqui a colheita (entrada) ou perdas (saída).</p>
      {low > 0 && <p className="flex items-center gap-2 rounded-2xl bg-amber-100 p-3 text-sm font-semibold text-amber-900"><AlertTriangle className="size-5 shrink-0" /> {low} produto(s) com estoque baixo (5 ou menos).</p>}
      {rows?.length === 0 && <p className={`${card} text-center text-muted-foreground`}>Cadastre produtos em Cadastros → Produto.</p>}
      {rows?.map((p) => (
        <div key={p.id} className={`${card} grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]`}>
          <div className="min-w-0">
            <p className="truncate font-bold">{p.name}</p>
            <p className={`text-lg font-black ${isLowStock(p.stock) ? "text-destructive" : "text-primary"}`}>{q3(p.stock)} {p.unit}</p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" aria-label={`Entrada ${p.name}`} onClick={() => setForm({ p, kind: "entrada", qty: "", desc: "" })}><ArrowDownCircle className="size-4" /> Entrada</Button>
            <Button size="sm" variant="outline" aria-label={`Saída ${p.name}`} onClick={() => setForm({ p, kind: "saida", qty: "", desc: "" })}><ArrowUpCircle className="size-4" /> Saída</Button>
          </div>
        </div>
      ))}
      {moves.length > 0 && (
        <section className={`${card} space-y-2`}>
          <h2 className="font-bold text-heading">Últimas movimentações</h2>
          {moves.map((m) => (
            <div key={m.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 border-b py-2 text-sm last:border-0">
              <div className="min-w-0"><p className="truncate font-semibold">{m.product_name}</p>
                <p className="truncate text-xs text-muted-foreground">{new Date(m.created_at).toLocaleString("pt-BR")} · {m.description}{m.created_by_name ? ` · ${m.created_by_name}` : ""}</p></div>
              <b className={m.kind === "entrada" ? "text-primary" : "text-destructive"}>{m.kind === "entrada" ? "+" : "−"}{q3(m.quantity)} {m.unit}</b>
            </div>
          ))}
        </section>
      )}
      <Dialog open={!!form} onOpenChange={(o) => { if (!o) setForm(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>{form?.kind === "entrada" ? "Entrada" : "Saída"}: {form?.p.name}</DialogTitle></DialogHeader>
          {form && <div className="space-y-3">
            <div><Label>Quantidade ({form.p.unit})</Label><Input aria-label="Quantidade" inputMode="decimal" className="h-12" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} /></div>
            <div><Label>Descrição</Label><Input aria-label="Descrição" className="h-12" placeholder={form.kind === "entrada" ? "Entrada manual (Colheita)" : "Saída manual"} value={form.desc} onChange={(e) => setForm({ ...form, desc: e.target.value })} /></div>
          </div>}
          <DialogFooter><Button className="h-12 w-full font-bold uppercase" onClick={() => void save()}>Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

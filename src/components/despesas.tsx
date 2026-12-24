import { AccountSelect, useAccounts } from "@/components/contas";
import { useCallback, useEffect, useMemo, useState } from "react";
import { MinusCircle, Pencil, Tags, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { br, brl, cleanCategoryName, DEFAULT_EXPENSE_CATEGORIES, today } from "@/lib/financeiro";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const sel = "h-12 w-full rounded-xl border bg-background px-3";
const card = "rounded-2xl bg-card p-4 shadow-sm";
const METHODS = ["Dinheiro", "PIX", "Transferência", "Boleto", "Cartão"];
type Cat = { id: string; name: string };
type Expense = { id: string; invoice_id: string | null; amount: number; entry_date: string; method: string; category: string; description: string };

/** Loads the tenant's expense categories, seeding the suggested list the first time. */
export function useExpenseCategories() {
  const [cats, setCats] = useState<Cat[] | null>(null);
  const load = useCallback(async () => {
    const { data, error } = await supabase.from("expense_categories").select("id, name").order("name");
    if (error) { toast.error("Não foi possível carregar as categorias."); setCats([]); return; }
    if ((data ?? []).length === 0) {
      const { data: seeded } = await supabase.from("expense_categories")
        .upsert(DEFAULT_EXPENSE_CATEGORIES.map((name) => ({ name })), { onConflict: "user_id,name", ignoreDuplicates: true })
        .select("id, name");
      setCats([...(seeded ?? [])].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")));
      return;
    }
    setCats(data ?? []);
  }, []);
  useEffect(() => { void load(); }, [load]);
  return { cats, reload: load };
}

function Categorias({ open, onClose, cats, reload }: { open: boolean; onClose: () => void; cats: Cat[]; reload: () => Promise<void> }) {
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<Cat | null>(null);
  async function save() {
    const others = cats.filter((c) => c.id !== editing?.id).map((c) => c.name);
    const n = cleanCategoryName(name, others);
    if (!n) { toast.error(name.trim() ? "Essa categoria já existe." : "Informe o nome da categoria."); return; }
    if (editing) {
      const { error } = await supabase.from("expense_categories").update({ name: n }).eq("id", editing.id);
      if (error) { toast.error("Não foi possível salvar."); return; }
      await supabase.from("cash_entries").update({ category: n }).eq("kind", "saida").eq("category", editing.name);
    } else {
      const { error } = await supabase.from("expense_categories").insert({ name: n });
      if (error) { toast.error("Não foi possível salvar."); return; }
    }
    toast.success("Categoria salva!"); setName(""); setEditing(null); await reload();
  }
  async function remove(c: Cat) {
    if (!confirm(`Excluir a categoria "${c.name}"? As despesas já lançadas continuam com esse nome.`)) return;
    const { error } = await supabase.from("expense_categories").delete().eq("id", c.id);
    if (error) toast.error("Não foi possível excluir."); else { toast.success("Categoria excluída."); await reload(); }
  }
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { setEditing(null); setName(""); onClose(); } }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Categorias de despesa</DialogTitle></DialogHeader>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <Input aria-label="Nome da categoria" placeholder="Ex.: Frete" className="h-12" value={name} onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") void save(); }} />
          <Button className="h-12 font-bold" onClick={() => void save()}>{editing ? "Salvar" : "Adicionar"}</Button>
        </div>
        {editing && <button type="button" className="text-left text-sm text-muted-foreground underline" onClick={() => { setEditing(null); setName(""); }}>Cancelar edição</button>}
        <ul className="divide-y">
          {cats.map((c) => (
            <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 py-2">
              <span className="truncate font-medium">{c.name}</span>
              <button type="button" aria-label={`Editar ${c.name}`} className="text-primary" onClick={() => { setEditing(c); setName(c.name); }}><Pencil className="size-5" /></button>
              <button type="button" aria-label={`Excluir ${c.name}`} className="text-destructive" onClick={() => void remove(c)}><Trash2 className="size-5" /></button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

export function Despesas() {
  const { accounts, defaultId, failed, ready } = useAccounts();
  const [accountId, setAccountId] = useState("");
  const [saving, setSaving] = useState(false);
  const { cats, reload } = useExpenseCategories();
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [filter, setFilter] = useState("");
  const [rows, setRows] = useState<Expense[] | null>(null);
  const [manage, setManage] = useState(false);
  const [form, setForm] = useState<null | { amount: string; date: string; method: string; category: string; description: string }>(null);
  const load = useCallback(async () => {
    let q = supabase.from("cash_entries").select("id, invoice_id, amount, entry_date, method, category, description").eq("kind", "saida")
      .order("entry_date", { ascending: false }).order("created_at", { ascending: false });
    if (start) q = q.gte("entry_date", start);
    if (end) q = q.lte("entry_date", end);
    if (filter) q = q.eq("category", filter);
    const { data, error } = await q;
    if (error) toast.error("Não foi possível carregar as despesas.");
    setRows((data ?? []) as Expense[]);
  }, [start, end, filter]);
  useEffect(() => { void load(); }, [load]);
  const total = useMemo(() => (rows ?? []).reduce((s, r) => s + Number(r.amount), 0), [rows]);

  async function save() {
    if (!form || saving) return;
    if (!accountId || failed) { toast.error("Escolha uma conta."); return; }
    const amount = Number(form.amount.replace(",", "."));
    if (!(amount > 0)) { toast.error("Informe um valor maior que zero."); return; }
    if (!form.category) { toast.error("Escolha a categoria."); return; }
    setSaving(true);
    const { error } = await supabase.from("cash_entries").insert({ account_id: accountId, kind: "saida", amount, entry_date: form.date, method: form.method, category: form.category, description: form.description.trim() });
    setSaving(false);
    if (error) { toast.error("Não foi possível salvar a despesa."); return; }
    toast.success("Despesa lançada!"); setForm(null); void load();
  }
  async function remove(r: Expense) {
    if (!confirm(r.invoice_id ? "Este imposto está vinculado a uma fatura. Excluir desfaz o recebimento e remove entrada e imposto juntos do caixa e da conta. Continuar?" : "Excluir esta despesa? Ela também sai do Controle de Caixa.")) return;
    const { error } = await supabase.rpc("delete_cash_entry", { _entry_id: r.id });
    if (error) toast.error("Não foi possível excluir."); else { toast.success("Despesa excluída."); void load(); }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Button variant="destructive" className="h-12 font-bold uppercase" disabled={!ready || failed} onClick={() => { setAccountId(defaultId); setForm({ amount: "", date: today(), method: "Dinheiro", category: cats?.[0]?.name ?? "", description: "" }); }}>
          <MinusCircle className="size-5" /> Nova despesa
        </Button>
        <Button variant="outline" className="h-12 font-bold uppercase" onClick={() => setManage(true)}><Tags className="size-5" /> Categorias</Button>
      </div>
      <div className={`${card} grid grid-cols-2 gap-3`}>
        <div><Label>Início</Label><Input aria-label="Início" type="date" className="h-12" value={start} onChange={(e) => setStart(e.target.value)} /></div>
        <div><Label>Fim</Label><Input aria-label="Fim" type="date" className="h-12" value={end} onChange={(e) => setEnd(e.target.value)} /></div>
        <div className="col-span-2"><Label>Categoria</Label>
          <select aria-label="Filtrar categoria" className={sel} value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">Todas</option>{cats?.map((c) => <option key={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>
      <div className={`${card} border-b-4 border-b-destructive`}>
        <p className="text-xs font-bold uppercase text-muted-foreground">Total de despesas</p>
        <p data-testid="total-despesas" className="text-2xl font-black text-destructive">{brl(total)}</p>
      </div>
      {rows?.length === 0 && <p className={`${card} text-center text-muted-foreground`}>Nenhuma despesa no período.</p>}
      {rows?.map((r) => (
        <div key={r.id} className={`${card} grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3`}>
          <div className="min-w-0">
            <p className="truncate font-semibold">{r.category}</p>
            <p className="truncate text-xs text-muted-foreground">{br(r.entry_date)} · {r.method}{r.description ? ` · ${r.description}` : ""}</p>
          </div>
          <b className="text-destructive">− {brl(r.amount)}</b>
          <button type="button" aria-label="Excluir despesa" className="text-destructive" onClick={() => void remove(r)}><Trash2 className="size-5" /></button>
        </div>
      ))}
      <Dialog open={!!form} onOpenChange={(o) => { if (!o) setForm(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Nova despesa</DialogTitle></DialogHeader>
          {form && (
            <div className="space-y-3">
              <div><Label>Categoria</Label>
                <select aria-label="Categoria" className={sel} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  <option value="" disabled>Escolha…</option>{cats?.map((c) => <option key={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div><Label>Valor (R$)</Label><Input aria-label="Valor (R$)" inputMode="decimal" className="h-12" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
              <div><Label>Data</Label><Input aria-label="Data" type="date" className="h-12" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
              <div><Label>Forma</Label>
                <select aria-label="Forma" className={sel} value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>{METHODS.map((m) => <option key={m}>{m}</option>)}</select>
              </div>
              <AccountSelect accounts={accounts} value={accountId} onChange={setAccountId} />
              <div><Label>Descrição</Label><Input aria-label="Descrição" className="h-12" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            </div>
          )}
          <DialogFooter><Button variant="destructive" className="h-12 w-full font-bold uppercase" disabled={saving || failed || !accountId} onClick={() => void save()}>Salvar despesa</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Categorias open={manage} onClose={() => setManage(false)} cats={cats ?? []} reload={reload} />
    </div>
  );
}

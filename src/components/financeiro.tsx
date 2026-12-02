import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { CheckCircle2, MinusCircle, PlusCircle, Printer, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useBrand } from "@/hooks/use-brand";
import { ComprovanteModal, type Receipt } from "@/components/comprovante";
import { br, brl, cashTotals, consolidateItems, invNo, today, type CashEntry } from "@/lib/financeiro";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

const sel = "h-12 w-full rounded-xl border bg-background px-3";
const card = "rounded-2xl bg-card p-4 shadow-sm";
const METHODS = ["Dinheiro", "PIX", "Transferência", "Boleto", "Cartão"];

type School = { id: string; name: string };
type Invoice = {
  id: string; invoice_number: number; school_id: string | null; school_name: string; issue_date: string;
  period_start: string | null; period_end: string | null; total: number; status: string;
  paid_at: string | null; payment_method: string | null;
  schools: { cnpj: string; city: string } | null;
};

function useSchools() {
  const [schools, setSchools] = useState<School[]>([]);
  useEffect(() => {
    void supabase.from("schools").select("id, name").order("name").then(({ data }) => setSchools(data ?? []));
  }, []);
  return schools;
}

function Confirm({ open, title, text, action, onCancel, onConfirm }: {
  open: boolean; title: string; text: string; action: string; onCancel: () => void; onConfirm: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={(o) => { if (!o) onCancel(); }}>
      <AlertDialogContent>
        <AlertDialogHeader><AlertDialogTitle>{title}</AlertDialogTitle><AlertDialogDescription>{text}</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={onConfirm}>{action}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/* ---------------- Gerar Faturas ---------------- */
type Pending = { id: string; order_number: number; delivery_date: string; total: number };

export function GerarFaturas({ onDone }: { onDone: () => void }) {
  const schools = useSchools();
  const [school, setSchool] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [rows, setRows] = useState<Pending[]>([]);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!school) { setRows([]); return; }
    let q = supabase.from("deliveries").select("id, order_number, delivery_date, total")
      .eq("school_id", school).is("invoice_id", null).order("delivery_date");
    if (start) q = q.gte("delivery_date", start);
    if (end) q = q.lte("delivery_date", end);
    void q.then(({ data }) => {
      const list = (data ?? []) as Pending[];
      setRows(list); setPicked(new Set(list.map((r) => r.id)));
    });
  }, [school, start, end]);

  const total = rows.filter((r) => picked.has(r.id)).reduce((a, r) => a + Number(r.total), 0);
  const toggle = (id: string) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  async function generate() {
    setSaving(true);
    const { error } = await supabase.rpc("create_invoice", {
      _school_id: school, _delivery_ids: [...picked], _start: start || rows[0]?.delivery_date || today(), _end: end || rows.at(-1)?.delivery_date || today(),
    });
    setSaving(false);
    if (error) { toast.error("Não foi possível gerar a fatura."); return; }
    toast.success("Fatura gerada!");
    onDone();
  }

  return (
    <div className="space-y-4 pb-28">
      <div className={`${card} space-y-3`}>
        <div><Label>Escola</Label>
          <select aria-label="Escola" className={sel} value={school} onChange={(e) => setSchool(e.target.value)}>
            <option value="">Escolha...</option>
            {schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><Label>Início</Label><Input aria-label="Início" type="date" className="h-12" value={start} onChange={(e) => setStart(e.target.value)} /></div>
          <div><Label>Fim</Label><Input aria-label="Fim" type="date" className="h-12" value={end} onChange={(e) => setEnd(e.target.value)} /></div>
        </div>
      </div>
      {school && rows.length === 0 && <p className={`${card} text-center text-muted-foreground`}>Nenhuma entrega sem fatura para essa escola no período.</p>}
      {rows.map((r) => (
        <label key={r.id} className={`${card} grid cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3`}>
          <input type="checkbox" className="size-5 accent-primary" checked={picked.has(r.id)} onChange={() => toggle(r.id)} />
          <span className="min-w-0"><b>Pedido #{String(r.order_number).padStart(5, "0")}</b><br /><span className="text-sm text-muted-foreground">{br(r.delivery_date)}</span></span>
          <b className="text-primary">{brl(r.total)}</b>
        </label>
      ))}
      {rows.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-10 border-t bg-card p-4 shadow-lg lg:left-[280px]">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
            <div><p className="text-xs font-bold uppercase text-muted-foreground">Total ({picked.size})</p><p className="text-xl font-black text-heading">{brl(total)}</p></div>
            <Button className="h-12 px-6 font-bold uppercase" disabled={picked.size === 0 || saving} onClick={() => void generate()}>Gerar fatura</Button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- Faturas / Recebimentos ---------------- */
function useInvoices(status: string, school: string) {
  const [rows, setRows] = useState<Invoice[] | null>(null);
  const load = useCallback(async () => {
    let q = supabase.from("invoices").select("id, invoice_number, school_id, school_name, issue_date, period_start, period_end, total, status, paid_at, payment_method, schools(cnpj, city)")
      .order("invoice_number", { ascending: false });
    if (status) q = q.eq("status", status);
    if (school) q = q.eq("school_id", school);
    const { data, error } = await q;
    if (error) toast.error("Não foi possível carregar as faturas.");
    setRows((data ?? []) as Invoice[]);
  }, [status, school]);
  useEffect(() => { void load(); }, [load]);
  return { rows, load };
}

function usePrintInvoice() {
  const { brand, logoUrl } = useBrand();
  const [r, setR] = useState<Receipt | null>(null);
  async function open(inv: Invoice) {
    const { data, error } = await supabase.from("delivery_items").select("product_name, quantity, unit_price, unit, deliveries!inner(invoice_id)").eq("deliveries.invoice_id", inv.id);
    if (error) { toast.error("Não foi possível abrir a fatura."); return; }
    setR({
      order_number: inv.invoice_number, label: "FATURA", date: inv.issue_date, school: inv.school_name,
      school_cnpj: inv.schools?.cnpj ?? "", school_city: inv.schools?.city ?? "",
      items: consolidateItems((data ?? []).map((i) => ({ product_name: i.product_name, quantity: Number(i.quantity), unit_price: Number(i.unit_price), unit: i.unit }))),
    });
  }
  const modal = r ? <ComprovanteModal r={r} brand={brand} logoUrl={logoUrl} waUrl={null} onClose={() => setR(null)} /> : null;
  return { open, modal };
}

function InvoiceCard({ inv, children }: { inv: Invoice; children: ReactNode }) {
  const paid = inv.status === "pago";
  return (
    <div className={`${card} space-y-3`}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
        <div className="min-w-0">
          <p className="truncate font-bold text-heading">{inv.school_name}</p>
          <p className="text-sm text-muted-foreground">Fatura {invNo(inv.invoice_number)} · {br(inv.issue_date)}</p>
          {inv.period_start && <p className="text-xs text-muted-foreground">Período {br(inv.period_start)} a {br(inv.period_end)}</p>}
          {paid && <p className="text-xs text-primary">Pago em {br(inv.paid_at)} · {inv.payment_method}</p>}
        </div>
        <div className="text-right">
          <p className="text-lg font-black">{brl(inv.total)}</p>
          <span className={`rounded-full px-2 py-0.5 text-xs font-bold uppercase ${paid ? "bg-primary/15 text-primary" : "bg-amber-100 text-amber-800"}`}>{paid ? "Paga" : "Pendente"}</span>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export function Faturas() {
  const [status, setStatus] = useState("");
  const { rows, load } = useInvoices(status, "");
  const print = usePrintInvoice();
  const [paying, setPaying] = useState<Invoice | null>(null);
  const [payDate, setPayDate] = useState(today());
  const [method, setMethod] = useState("Dinheiro");
  const [removing, setRemoving] = useState<Invoice | null>(null);

  async function pay() {
    if (!paying) return;
    const { error } = await supabase.rpc("pay_invoice", { _invoice_id: paying.id, _paid_at: payDate, _method: method });
    if (error) toast.error("Não foi possível registrar o recebimento.");
    else toast.success("Recebimento confirmado e lançado no caixa!");
    setPaying(null); void load();
  }
  async function remove() {
    if (!removing) return;
    const { error } = await supabase.from("invoices").delete().eq("id", removing.id);
    if (error) toast.error("Não foi possível excluir a fatura.");
    else toast.success("Fatura excluída. As entregas voltaram para faturar.");
    setRemoving(null); void load();
  }

  return (
    <div className="space-y-4">
      <div className={card}><Label>Filtrar por status</Label>
        <select aria-label="Filtrar por status" className={sel} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Todas as faturas</option><option value="pendente">Apenas pendentes</option><option value="pago">Apenas pagas</option>
        </select>
      </div>
      {rows?.length === 0 && <p className={`${card} text-center text-muted-foreground`}>Nenhuma fatura.</p>}
      {rows?.map((inv) => (
        <InvoiceCard key={inv.id} inv={inv}>
          <Button variant="outline" size="sm" onClick={() => void print.open(inv)}><Printer className="size-4" /> Imprimir</Button>
          {inv.status === "pendente" && <Button size="sm" onClick={() => { setPaying(inv); setPayDate(today()); setMethod("Dinheiro"); }}><CheckCircle2 className="size-4" /> Receber</Button>}
          <Button variant="outline" size="sm" className="text-destructive" onClick={() => setRemoving(inv)}><Trash2 className="size-4" /> Excluir</Button>
        </InvoiceCard>
      ))}
      <Dialog open={!!paying} onOpenChange={(o) => { if (!o) setPaying(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Receber fatura {paying && invNo(paying.invoice_number)}</DialogTitle></DialogHeader>
          <p className="text-2xl font-black text-heading">{paying && brl(paying.total)}</p>
          <div><Label>Data do pagamento</Label><Input aria-label="Data do pagamento" type="date" className="h-12" value={payDate} onChange={(e) => setPayDate(e.target.value)} /></div>
          <div><Label>Forma de pagamento</Label>
            <select aria-label="Forma de pagamento" className={sel} value={method} onChange={(e) => setMethod(e.target.value)}>{METHODS.map((m) => <option key={m}>{m}</option>)}</select>
          </div>
          <DialogFooter><Button className="h-12 w-full font-bold uppercase" disabled={!payDate} onClick={() => void pay()}>Confirmar recebimento</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Confirm open={!!removing} title="Excluir fatura?" action="Excluir"
        text="As entregas dessa fatura voltam a ficar disponíveis para faturar. Se ela estava paga, a entrada no caixa também é removida."
        onCancel={() => setRemoving(null)} onConfirm={() => void remove()} />
      {print.modal}
    </div>
  );
}

export function Recebimentos() {
  const schools = useSchools();
  const [school, setSchool] = useState("");
  const { rows, load } = useInvoices("pago", school);
  const print = usePrintInvoice();
  const [undoing, setUndoing] = useState<Invoice | null>(null);
  const total = (rows ?? []).reduce((a, r) => a + Number(r.total), 0);

  async function undo() {
    if (!undoing) return;
    const { error } = await supabase.rpc("unpay_invoice", { _invoice_id: undoing.id });
    if (error) toast.error("Não foi possível desfazer.");
    else toast.success("Recebimento desfeito. A fatura voltou para pendente.");
    setUndoing(null); void load();
  }

  return (
    <div className="space-y-4">
      <div className={card}><Label>Filtrar escola</Label>
        <select aria-label="Filtrar escola" className={sel} value={school} onChange={(e) => setSchool(e.target.value)}>
          <option value="">Todas</option>{schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>
      <div className={`${card} border-b-4 border-b-primary`}>
        <p className="text-xs font-bold uppercase text-muted-foreground">Total recebido</p>
        <p className="text-2xl font-black text-heading">{brl(total)}</p>
      </div>
      {rows?.length === 0 && <p className={`${card} text-center text-muted-foreground`}>Nenhum recebimento.</p>}
      {rows?.map((inv) => (
        <InvoiceCard key={inv.id} inv={inv}>
          <Button variant="outline" size="sm" onClick={() => void print.open(inv)}><Printer className="size-4" /> Imprimir</Button>
          <Button variant="outline" size="sm" onClick={() => setUndoing(inv)}><RotateCcw className="size-4" /> Desfazer</Button>
        </InvoiceCard>
      ))}
      <Confirm open={!!undoing} title="Desfazer recebimento?" action="Desfazer"
        text="A fatura volta para pendente e a entrada correspondente sai do caixa."
        onCancel={() => setUndoing(null)} onConfirm={() => void undo()} />
      {print.modal}
    </div>
  );
}

/* ---------------- Controle de Caixa ---------------- */
export function Caixa() {
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [rows, setRows] = useState<CashEntry[] | null>(null);
  const [form, setForm] = useState<null | { kind: "entrada" | "saida"; amount: string; date: string; method: string; category: string; description: string }>(null);
  const [removing, setRemoving] = useState<CashEntry | null>(null);

  const load = useCallback(async () => {
    let q = supabase.from("cash_entries").select("id, kind, amount, entry_date, method, category, description, invoice_id")
      .order("entry_date", { ascending: false }).order("created_at", { ascending: false });
    if (start) q = q.gte("entry_date", start);
    if (end) q = q.lte("entry_date", end);
    const { data, error } = await q;
    if (error) toast.error("Não foi possível carregar o caixa.");
    setRows((data ?? []) as CashEntry[]);
  }, [start, end]);
  useEffect(() => { void load(); }, [load]);
  const t = useMemo(() => cashTotals(rows ?? []), [rows]);

  async function save() {
    if (!form) return;
    const amount = Number(form.amount.replace(",", "."));
    if (!(amount > 0)) { toast.error("Informe um valor maior que zero."); return; }
    const { error } = await supabase.from("cash_entries").insert({
      kind: form.kind, amount, entry_date: form.date, method: form.method,
      category: form.category.trim() || (form.kind === "entrada" ? "Vendas" : "Despesas"), description: form.description.trim(),
    });
    if (error) { toast.error("Não foi possível salvar o lançamento."); return; }
    toast.success("Lançamento salvo!");
    setForm(null); void load();
  }
  async function remove() {
    if (!removing) return;
    const { error } = await supabase.rpc("delete_cash_entry", { _entry_id: removing.id });
    if (error) toast.error("Não foi possível excluir.");
    else toast.success(removing.invoice_id ? "Lançamento excluído. A fatura voltou para pendente." : "Lançamento excluído.");
    setRemoving(null); void load();
  }
  const openForm = (kind: "entrada" | "saida") => setForm({ kind, amount: "", date: today(), method: "Dinheiro", category: kind === "entrada" ? "Vendas" : "Despesas", description: "" });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Button className="h-12 font-bold uppercase" onClick={() => openForm("entrada")}><PlusCircle className="size-5" /> Nova entrada</Button>
        <Button variant="destructive" className="h-12 font-bold uppercase" onClick={() => openForm("saida")}><MinusCircle className="size-5" /> Nova saída</Button>
      </div>
      <div className={`${card} grid grid-cols-2 gap-3`}>
        <div><Label>Início</Label><Input aria-label="Início" type="date" className="h-12" value={start} onChange={(e) => setStart(e.target.value)} /></div>
        <div><Label>Fim</Label><Input aria-label="Fim" type="date" className="h-12" value={end} onChange={(e) => setEnd(e.target.value)} /></div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div className={`${card} border-b-4 border-b-primary p-3`}><p className="text-[10px] font-bold uppercase text-muted-foreground">Entradas</p><p className="font-black text-primary">{brl(t.entradas)}</p></div>
        <div className={`${card} border-b-4 border-b-destructive p-3`}><p className="text-[10px] font-bold uppercase text-muted-foreground">Saídas</p><p className="font-black text-destructive">{brl(t.saidas)}</p></div>
        <div className={`${card} border-b-4 border-b-heading p-3`}><p className="text-[10px] font-bold uppercase text-muted-foreground">Saldo</p><p data-testid="saldo" className="font-black text-heading">{brl(t.saldo)}</p></div>
      </div>
      {rows?.length === 0 && <p className={`${card} text-center text-muted-foreground`}>Nenhum lançamento no período.</p>}
      {rows?.map((r) => (
        <div key={r.id} className={`${card} grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3`}>
          <div className="min-w-0">
            <p className="truncate font-semibold">{r.description || r.category}</p>
            <p className="text-xs text-muted-foreground">{br(r.entry_date)} · {r.method} · {r.category}</p>
          </div>
          <b className={r.kind === "entrada" ? "text-primary" : "text-destructive"}>{r.kind === "entrada" ? "+" : "−"} {brl(r.amount)}</b>
          <button type="button" aria-label="Excluir lançamento" className="text-destructive" onClick={() => setRemoving(r)}><Trash2 className="size-5" /></button>
        </div>
      ))}
      <Dialog open={!!form} onOpenChange={(o) => { if (!o) setForm(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>{form?.kind === "saida" ? "Nova saída" : "Nova entrada"}</DialogTitle></DialogHeader>
          {form && (
            <div className="space-y-3">
              <div><Label>Valor (R$)</Label><Input aria-label="Valor (R$)" inputMode="decimal" className="h-12" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
              <div><Label>Data</Label><Input aria-label="Data" type="date" className="h-12" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
              <div><Label>Forma</Label>
                <select aria-label="Forma" className={sel} value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>{METHODS.map((m) => <option key={m}>{m}</option>)}</select>
              </div>
              <div><Label>Categoria</Label><Input aria-label="Categoria" className="h-12" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
              <div><Label>Descrição</Label><Input aria-label="Descrição" className="h-12" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            </div>
          )}
          <DialogFooter><Button className="h-12 w-full font-bold uppercase" onClick={() => void save()}>Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Confirm open={!!removing} title="Excluir lançamento?" action="Excluir"
        text={removing?.invoice_id ? "Esse lançamento veio do pagamento de uma fatura. Ao excluir, a fatura volta para pendente." : "Esse lançamento será removido do caixa."}
        onCancel={() => setRemoving(null)} onConfirm={() => void remove()} />
    </div>
  );
}

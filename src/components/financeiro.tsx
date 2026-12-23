import { getRouteApi, Link } from "@tanstack/react-router";
import { AccountSelect, useAccounts } from "@/components/contas";
import { invoiceRetention, type RetentionMode } from "@/lib/invoice-retention";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, FileText, MinusCircle, Pencil, PlusCircle, Printer, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useBrand } from "@/hooks/use-brand";
import { FaturaModal } from "@/components/fatura";
import { deliverFile, type InvoiceDoc } from "@/lib/invoice-pdf";
import { buildReportPdf, reportFileName, type ReportDoc } from "@/lib/report-pdf";
import { br, brl, canDeleteInvoice, monthBounds, monthClosing, monthLabel, shiftMonth, consolidateItems, invNo, pendingDeliveries, pickedTotal, today, type CashEntry } from "@/lib/financeiro";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useExpenseCategories } from "@/components/despesas";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

const sel = "h-12 w-full rounded-xl border bg-background px-3";
const card = "rounded-2xl bg-card p-4 shadow-sm";
const METHODS = ["Dinheiro", "PIX", "Transferência", "Boleto", "Cartão"];

type School = { id: string; name: string };
type Invoice = {
  id: string; invoice_number: number; school_id: string | null; school_name: string; issue_date: string;
  period_start: string | null; period_end: string | null; total: number; status: string;
  paid_at: string | null; payment_method: string | null; fiscal_note_number: string | null;
  retention_amount: number;
  schools: { cnpj: string; city: string; address: string } | null;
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
type PItem = { id: string; product_name: string; quantity: number; unit: string; unit_price: number; subtotal: number; invoice_id: string | null };
type Pending = { id: string; order_number: number; delivery_date: string; delivery_items: PItem[] };
const qty = (i: PItem) => `${Number(i.quantity).toString().replace(".", ",")} ${i.unit}`;

export function GerarFaturas({ onDone }: { onDone: () => void }) {
  const schools = useSchools();
  const [school, setSchool] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [rows, setRows] = useState<Pending[]>([]);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!school) { setRows([]); return; }
    let q = supabase.from("deliveries").select("id, order_number, delivery_date, delivery_items(id, product_name, quantity, unit, unit_price, subtotal, invoice_id)")
      .eq("school_id", school).order("delivery_date");
    if (start) q = q.gte("delivery_date", start);
    if (end) q = q.lte("delivery_date", end);
    void q.then(({ data }) => {
      const list = pendingDeliveries((data ?? []) as Pending[]);
      setRows(list); setPicked(new Set(list.flatMap((r) => r.delivery_items.map((i) => i.id)))); setOpen(new Set());
    });
  }, [school, start, end]);

  const allItems = rows.flatMap((r) => r.delivery_items);
  const total = pickedTotal(allItems, picked);
  const toggleIds = (ids: string[], on: boolean) => setPicked((p) => { const n = new Set(p); ids.forEach((id) => on ? n.add(id) : n.delete(id)); return n; });
  const toggleOpen = (id: string) => setOpen((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  async function generate() {
    setSaving(true);
    const { error } = await supabase.rpc("create_invoice_items", {
      _school_id: school, _item_ids: [...picked], _start: start || rows[0]?.delivery_date || today(), _end: end || rows.at(-1)?.delivery_date || today(),
    });
    setSaving(false);
    if (error) { toast.error("Não foi possível gerar a fatura."); return; }
    toast.success(picked.size < allItems.length ? "Fatura gerada! Os produtos desmarcados continuam pendentes." : "Fatura gerada!");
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
      {school && rows.length === 0 && <p className={`${card} text-center text-muted-foreground`}>Nenhum produto pendente de fatura para essa escola no período.</p>}
      {rows.length > 0 && <p className="text-sm text-muted-foreground">Toque em "Produtos" para desmarcar itens. Os desmarcados ficam pendentes para a próxima fatura.</p>}
      {rows.map((r) => {
        const ids = r.delivery_items.map((i) => i.id);
        const n = ids.filter((id) => picked.has(id)).length;
        const no = String(r.order_number).padStart(5, "0");
        return (
          <div key={r.id} className={`${card} space-y-3`}>
            <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
              <input type="checkbox" aria-label={`Pedido #${no}`} className="size-5 accent-primary" checked={n === ids.length}
                ref={(el) => { if (el) el.indeterminate = n > 0 && n < ids.length; }} onChange={(e) => toggleIds(ids, e.target.checked)} />
              <span className="min-w-0"><b>Pedido #{no}</b><br /><span className="text-sm text-muted-foreground">{br(r.delivery_date)} · {n}/{ids.length} produtos</span></span>
              <b className="text-primary">{brl(pickedTotal(r.delivery_items, picked))}</b>
            </div>
            <Button variant="ghost" size="sm" aria-expanded={open.has(r.id)} onClick={() => toggleOpen(r.id)}>{open.has(r.id) ? "Ocultar produtos" : "Produtos"}</Button>
            {open.has(r.id) && (
              <div className="space-y-2 border-t pt-3">
                {r.delivery_items.map((i) => (
                  <label key={i.id} className="grid cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 text-sm">
                    <input type="checkbox" aria-label={`${i.product_name} do pedido #${no}`} className="size-5 accent-primary" checked={picked.has(i.id)} onChange={(e) => toggleIds([i.id], e.target.checked)} />
                    <span className="min-w-0 break-words">{i.product_name} — {qty(i)}</span>
                    <span>{brl(i.subtotal)}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        );
      })}
      {rows.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-10 border-t bg-card p-4 shadow-lg lg:left-[280px]">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
            <div><p className="text-xs font-bold uppercase text-muted-foreground">Total ({picked.size} produtos)</p><p className="text-xl font-black text-heading">{brl(total)}</p></div>
            <Button className="h-12 px-6 font-bold uppercase" disabled={picked.size === 0 || saving} onClick={() => void generate()}>Gerar fatura</Button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- Editar Fatura ---------------- */
type EItem = PItem & { deliveries: { order_number: number; delivery_date: string } | null };

function EditInvoice({ inv, onClose, onSaved }: { inv: Invoice; onClose: () => void; onSaved: () => void }) {
  const [items, setItems] = useState<EItem[] | null>(null);
  const [keep, setKeep] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    void supabase.from("delivery_items").select("id, product_name, quantity, unit, unit_price, subtotal, invoice_id, deliveries(order_number, delivery_date)")
      .eq("invoice_id", inv.id).order("created_at").then(({ data, error }) => {
        if (error) toast.error("Não foi possível carregar os produtos da fatura.");
        const list = (data ?? []) as EItem[];
        setItems(list); setKeep(new Set(list.map((i) => i.id)));
      });
  }, [inv.id]);
  const removed = (items ?? []).filter((i) => !keep.has(i.id)).map((i) => i.id);
  async function save() {
    setSaving(true);
    const { error } = await supabase.rpc("remove_invoice_items", { _invoice_id: inv.id, _item_ids: removed });
    setSaving(false);
    if (error) { toast.error("Não foi possível salvar a fatura."); return; }
    toast.success("Fatura atualizada. Os produtos removidos voltaram para faturar.");
    onSaved();
  }
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Editar fatura {invNo(inv.invoice_number)}</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Desmarque os produtos que devem sair desta fatura. Eles ficam pendentes para a próxima.</p>
        {items === null ? <p className="text-muted-foreground">Carregando…</p> : (
          <div className="space-y-2">
            {items.map((i) => (
              <label key={i.id} className="grid cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 text-sm">
                <input type="checkbox" aria-label={`Manter ${i.product_name}`} className="size-5 accent-primary" checked={keep.has(i.id)}
                  onChange={(e) => setKeep((p) => { const n = new Set(p); if (e.target.checked) n.add(i.id); else n.delete(i.id); return n; })} />
                <span className="min-w-0 break-words">{i.product_name} — {qty(i)}<br /><span className="text-xs text-muted-foreground">Pedido #{String(i.deliveries?.order_number ?? 0).padStart(5, "0")} · {br(i.deliveries?.delivery_date ?? null)}</span></span>
                <span>{brl(i.subtotal)}</span>
              </label>
            ))}
          </div>
        )}
        <p className="text-lg font-black text-heading">Novo total: {brl(pickedTotal(items ?? [], keep))}</p>
        {items && keep.size === 0 && <p role="alert" className="text-sm text-destructive">A fatura precisa manter pelo menos um produto. Para tirar tudo, exclua a fatura.</p>}
        <DialogFooter><Button className="h-12 w-full font-bold uppercase" disabled={saving || removed.length === 0 || keep.size === 0} onClick={() => void save()}>Salvar alterações</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- Faturas / Recebimentos ---------------- */
function useInvoices(status: string, school: string) {
  const [rows, setRows] = useState<Invoice[] | null>(null);
  const load = useCallback(async () => {
    let q = supabase.from("invoices").select("id, invoice_number, school_id, school_name, issue_date, period_start, period_end, total, status, paid_at, payment_method, fiscal_note_number, retention_amount, schools(cnpj, city, address)")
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
  const [r, setR] = useState<InvoiceDoc | null>(null);
  async function open(inv: Invoice) {
    const { data, error } = await supabase.from("delivery_items").select("product_name, quantity, unit_price, unit").eq("invoice_id", inv.id);
    if (error) { toast.error("Não foi possível abrir a fatura."); return; }
    setR({
      number: inv.invoice_number, date: inv.issue_date, period_start: inv.period_start, period_end: inv.period_end, fiscal_note_number: inv.fiscal_note_number,
      school: inv.school_name, school_cnpj: inv.schools?.cnpj ?? "", school_city: inv.schools?.city ?? "", school_address: inv.schools?.address ?? "",
      items: consolidateItems((data ?? []).map((i) => ({ product_name: i.product_name, quantity: Number(i.quantity), unit_price: Number(i.unit_price), unit: i.unit }))),
    });
  }
  const modal = r ? <FaturaModal d={r} brand={brand} logoUrl={logoUrl} onClose={() => setR(null)} /> : null;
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
          {paid && inv.fiscal_note_number && <p className="text-sm font-semibold text-primary wrap-anywhere">Nota Fiscal: {inv.fiscal_note_number}</p>}
          {paid && Number(inv.retention_amount) > 0 && <p className="text-sm">Impostos: {brl(inv.retention_amount)} · Líquido: {brl(Number(inv.total) - Number(inv.retention_amount))}</p>}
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
  const { accounts, defaultId, failed, ready } = useAccounts();
  const [accountId, setAccountId] = useState("");
  const [status, setStatus] = useState("");
  const { rows, load } = useInvoices(status, "");
  const print = usePrintInvoice();
  const [paying, setPaying] = useState<Invoice | null>(null);
  const [payDate, setPayDate] = useState(today());
  const [method, setMethod] = useState("Dinheiro");
  const [fiscalNote, setFiscalNote] = useState("");
  const [retentionMode, setRetentionMode] = useState<RetentionMode>("percent");
  const [retentionInput, setRetentionInput] = useState("");
  const retention = invoiceRetention(Number(paying?.total ?? 0), retentionMode, retentionInput);
  const [payBusy, setPayBusy] = useState(false);
  const [removing, setRemoving] = useState<Invoice | null>(null);
  const [editing, setEditing] = useState<Invoice | null>(null);

  async function pay() {
    if (!paying || payBusy) return;
    if (!accountId || failed) { toast.error("Escolha uma conta para receber a fatura."); return; }
    if (retention.error) { toast.error(retention.error); return; }
    setPayBusy(true);
    const { error } = await supabase.rpc("pay_invoice_with_retention", { _invoice_id: paying.id, _paid_at: payDate, _method: method, _fiscal_note_number: fiscalNote.trim(), _account_id: accountId, _retention_mode: retentionMode, _retention_value: retention.value });
    setPayBusy(false);
    if (error) { toast.error("Não foi possível registrar o recebimento. Confira os dados e tente novamente."); return; }
    toast.success("Recebimento confirmado e lançado no caixa!");
    setPaying(null); void load();
  }
  async function remove() {
    if (!removing) return;
    if (!canDeleteInvoice(removing.status)) {
      toast.error("Não é permitido excluir uma fatura já recebida.");
      setRemoving(null);
      return;
    }
    const { data, error } = await supabase.from("invoices").delete().eq("id", removing.id).eq("status", "pendente").select("id");
    if (error) toast.error(error.code === "P0001" ? "Não é permitido excluir uma fatura já recebida." : "Não foi possível excluir a fatura.");
    else if (!data?.length) toast.error("A fatura não foi excluída. Ela pode já ter sido recebida; confira a lista atualizada.");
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
          {inv.status === "pendente" && <Button size="sm" disabled={!ready || failed} onClick={() => { setPaying(inv); setAccountId(defaultId); setPayDate(today()); setMethod("Dinheiro"); setFiscalNote(""); setRetentionMode("percent"); setRetentionInput(""); }}><CheckCircle2 className="size-4" /> Receber</Button>}
          {inv.status === "pendente" && <Button variant="outline" size="sm" onClick={() => setEditing(inv)}><Pencil className="size-4" /> Editar</Button>}
          {canDeleteInvoice(inv.status) && <Button variant="outline" size="sm" className="text-destructive" onClick={() => setRemoving(inv)}><Trash2 className="size-4" /> Excluir</Button>}
        </InvoiceCard>
      ))}
      <Dialog open={!!paying} onOpenChange={(o) => { if (!o) setPaying(null); }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader><DialogTitle>Receber fatura {paying && invNo(paying.invoice_number)}</DialogTitle></DialogHeader>
          <p className="text-2xl font-black text-heading">{paying && brl(paying.total)}</p>
          <div><Label>Data do pagamento</Label><Input aria-label="Data do pagamento" type="date" className="h-12" value={payDate} onChange={(e) => setPayDate(e.target.value)} /></div>
          <div><Label htmlFor="fiscal-note">Número da Nota Fiscal</Label><Input id="fiscal-note" className="h-12" maxLength={80} placeholder="Ex.: NF-e 003.120" value={fiscalNote} onChange={(e) => setFiscalNote(e.target.value)} /><p className="mt-1 text-xs text-muted-foreground">Opcional. A nota será vinculada a esta fatura e exibida para a escola.</p></div>
          <div><Label>Forma de pagamento</Label>
            <select aria-label="Forma de pagamento" className={sel} value={method} onChange={(e) => setMethod(e.target.value)}>{METHODS.map((m) => <option key={m}>{m}</option>)}</select>
          </div>
          <AccountSelect accounts={accounts} value={accountId} onChange={setAccountId} />
          <div className="space-y-2 rounded-xl border p-3">
            <p className="font-semibold">Retenção de imposto (opcional)</p>
            <div className="grid grid-cols-2 gap-3">
              <div><Label htmlFor="retention-mode">Informar em</Label><select id="retention-mode" className={sel} value={retentionMode} onChange={(e) => { setRetentionMode(e.target.value === "amount" ? "amount" : "percent"); setRetentionInput(""); }}><option value="percent">Percentual (%)</option><option value="amount">Valor (R$)</option></select></div>
              <div><Label htmlFor="retention-input">{retentionMode === "percent" ? "Percentual (%)" : "Valor (R$)"}</Label><Input id="retention-input" inputMode="decimal" className="h-12" placeholder="0" value={retentionInput} onChange={(e) => setRetentionInput(e.target.value)} /></div>
            </div>
            <p className="text-xs text-muted-foreground">Categoria fixa: <b>Impostos</b>. A despesa será lançada na mesma conta e data do recebimento.</p>
            {retention.error && <p role="alert" className="text-sm text-destructive">{retention.error}</p>}
            <div className="space-y-1 border-t pt-2 text-sm"><p>Valor da fatura: {brl(paying?.total ?? 0)}</p><p>Imposto retido: {brl(retention.amount)}</p><p className="font-bold text-primary">Líquido na conta: {brl(retention.net)}</p></div>
          </div>
          <DialogFooter><Button className="h-12 w-full font-bold uppercase" disabled={!payDate || !accountId || failed || payBusy || !!retention.error} onClick={() => void pay()}>{payBusy ? "Registrando…" : "Confirmar recebimento"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Confirm open={!!removing} title="Excluir fatura?" action="Excluir"
        text="Os produtos dessa fatura pendente voltam a ficar disponíveis para faturar."
        onCancel={() => setRemoving(null)} onConfirm={() => void remove()} />
      {print.modal}
      {editing && <EditInvoice inv={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); void load(); }} />}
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
        text="A fatura volta para pendente. A entrada e o imposto retido são removidos juntos do caixa e da conta."
        onCancel={() => setUndoing(null)} onConfirm={() => void undo()} />
      {print.modal}
    </div>
  );
}

/* ---------------- Controle de Caixa ---------------- */
export function Caixa() {
  const { accounts, defaultId, failed, ready } = useAccounts();
  const [accountId, setAccountId] = useState("");
  const accountSearch = getRouteApi("/financeiro").useSearch();
  const accountNavigate = getRouteApi("/financeiro").useNavigate();
  const filterAccount = accountSearch.conta ?? "";
  const currentMonth = today().slice(0, 7);
  const [month, setMonth] = useState(currentMonth);
  const [rows, setRows] = useState<CashEntry[] | null>(null);
  const [before, setBefore] = useState<Pick<CashEntry, "kind" | "amount">[]>([]);
  const [showClosing, setShowClosing] = useState(false);
  const [thermal, setThermal] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const { brand, logoUrl } = useBrand();
  const [form, setForm] = useState<null | { kind: "entrada" | "saida"; amount: string; date: string; method: string; category: string; description: string }>(null);
  const [removing, setRemoving] = useState<CashEntry | null>(null);
  const { cats } = useExpenseCategories();

  const load = useCallback(async () => {
    let q = supabase.from("cash_entries").select("id, kind, amount, entry_date, method, category, description, invoice_id, account_id")
      .order("entry_date", { ascending: false }).order("created_at", { ascending: false });
    const { start, end } = monthBounds(month);
    q = q.gte("entry_date", start).lte("entry_date", end);
    let prevQuery = supabase.from("cash_entries").select("kind, amount").lt("entry_date", start);
    if (filterAccount === "unassigned") { q = q.is("account_id", null); prevQuery = prevQuery.is("account_id", null); }
    else if (filterAccount) { q = q.eq("account_id", filterAccount); prevQuery = prevQuery.eq("account_id", filterAccount); }
    const [cur, prev] = await Promise.all([q, prevQuery]);
    if (cur.error || prev.error) toast.error("Não foi possível carregar o caixa.");
    setRows((cur.data ?? []) as CashEntry[]);
    setBefore((prev.data ?? []) as Pick<CashEntry, "kind" | "amount">[]);
  }, [month, filterAccount]);
  useEffect(() => { setRows(null); void load(); }, [load]);
  const c = useMemo(() => monthClosing(before, rows ?? []), [before, rows]);
  const sections = [["Entradas por forma", c.entradasPorForma], ["Saídas por forma", c.saidasPorForma], ["Despesas por categoria", c.saidasPorCategoria]] as const;

  useEffect(() => {
    if (!thermal) return;
    document.body.classList.add("printing-receipt");
    const done = () => setThermal(false);
    window.addEventListener("afterprint", done);
    const t = setTimeout(() => window.print(), 300);
    return () => { clearTimeout(t); window.removeEventListener("afterprint", done); document.body.classList.remove("printing-receipt"); };
  }, [thermal]);

  async function exportPdf() {
    const doc: ReportDoc = {
      title: "Fechamento de Caixa", filters: `Mês de referência: ${monthLabel(month)} · Conta: ${filterAccount === "unassigned" ? "Sem conta vinculada" : accounts.find((a) => a.id === filterAccount)?.name ?? "Todas"} · Sem saldo inicial e transferências`,
      kpis: [{ label: "Saldo anterior", value: brl(c.anterior) }, { label: "(+) Entradas", value: brl(c.entradas) }, { label: "(−) Saídas", value: brl(c.saidas) }, { label: "(=) Saldo final", value: brl(c.final) }],
      head: ["Seção", "Descrição", "Valor"], align: ["left", "left", "right"],
      rows: sections.flatMap(([title, list]) => list.length ? list.map((i) => [title, i.name, brl(i.total)]) : [[title, "Nenhum lançamento", "—"]]),
      foot: ["", "Saldo de lançamentos", brl(c.final)],
    };
    setPdfBusy(true);
    try { await deliverFile(await buildReportPdf(doc, brand, logoUrl), reportFileName(doc)); }
    catch { toast.error("Não foi possível gerar o PDF."); }
    finally { setPdfBusy(false); }
  }

  async function save() {
    if (!form) return;
    if (!accountId || failed) { toast.error("Escolha uma conta."); return; }
    const amount = Number(form.amount.replace(",", "."));
    if (!(amount > 0)) { toast.error("Informe um valor maior que zero."); return; }
    const { error } = await supabase.from("cash_entries").insert({
      account_id: accountId, kind: form.kind, amount, entry_date: form.date, method: form.method,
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
  const openForm = (kind: "entrada" | "saida") => { setAccountId(defaultId); setForm({ kind, amount: "", date: today(), method: "Dinheiro", category: kind === "entrada" ? "Vendas" : (cats?.[0]?.name ?? "Outros"), description: "" }); };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Button className="h-12 font-bold uppercase" disabled={!ready || failed} onClick={() => openForm("entrada")}><PlusCircle className="size-5" /> Nova entrada</Button>
        <Button variant="destructive" className="h-12 font-bold uppercase" disabled={!ready || failed} onClick={() => openForm("saida")}><MinusCircle className="size-5" /> Nova saída</Button>
      </div>
      <div className={`${card} space-y-2`}><Label>Filtrar conta</Label><select aria-label="Filtrar conta" className={sel} value={filterAccount} onChange={(e) => void accountNavigate({ search: (prev) => ({ ...prev, conta: e.target.value }) })}><option value="">Todas</option><option value="unassigned">Sem conta vinculada (antigos)</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select><p className="text-xs text-muted-foreground">Este fechamento mostra entradas e despesas. Saldo inicial e transferências estão no extrato de Contas.</p><Link to="/financeiro" search={{ aba: "contas" }} className="text-sm font-bold text-primary underline">Contas e transferências</Link></div>
      <div className={`${card} grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2`}>
        <Button variant="outline" size="icon" className="size-12" aria-label="Mês anterior" onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft className="size-5" /></Button>
        <div className="min-w-0 text-center">
          <p className="truncate text-lg font-black text-heading">{monthLabel(month)}</p>
          {month !== currentMonth && <button type="button" className="text-xs font-bold text-primary underline" onClick={() => setMonth(currentMonth)}>Mês atual</button>}
        </div>
        <Button variant="outline" size="icon" className="size-12" aria-label="Próximo mês" onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight className="size-5" /></Button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className={`${card} border-b-4 border-b-muted-foreground p-3`}><p className="text-[10px] font-bold uppercase text-muted-foreground">Saldo anterior</p><p data-testid="saldo-anterior" className="font-black">{brl(c.anterior)}</p></div>
        <div className={`${card} border-b-4 border-b-primary p-3`}><p className="text-[10px] font-bold uppercase text-muted-foreground">(+) Entradas do mês</p><p className="font-black text-primary">{brl(c.entradas)}</p></div>
        <div className={`${card} border-b-4 border-b-destructive p-3`}><p className="text-[10px] font-bold uppercase text-muted-foreground">(−) Saídas do mês</p><p className="font-black text-destructive">{brl(c.saidas)}</p></div>
        <div className={`${card} border-b-4 border-b-heading p-3`}><p className="text-[10px] font-bold uppercase text-muted-foreground">(=) Saldo de lançamentos</p><p data-testid="saldo" className="font-black text-heading">{brl(c.final)}</p></div>
      </div>
      <Button variant="outline" className="h-12 w-full font-bold uppercase" onClick={() => setShowClosing(true)}><FileText className="size-5" /> Fechamento do mês</Button>
      {rows?.length === 0 && <p className={`${card} text-center text-muted-foreground`}>Nenhum lançamento neste mês.</p>}
      {rows?.map((r) => (
        <div key={r.id} className={`${card} grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3`}>
          <div className="min-w-0">
            <p className="truncate font-semibold">{r.description || r.category}</p>
            <p className="text-xs text-muted-foreground">{br(r.entry_date)} · {r.method} · {r.category} · {accounts.find((a) => a.id === r.account_id)?.name ?? "Sem conta vinculada"}</p>
          </div>
          <b className={r.kind === "entrada" ? "text-primary" : "text-destructive"}>{r.kind === "entrada" ? "+" : "−"} {brl(r.amount)}</b>
          <button type="button" aria-label="Excluir lançamento" className="text-destructive" onClick={() => setRemoving(r)}><Trash2 className="size-5" /></button>
        </div>
      ))}
      {thermal && createPortal(
        <div id="receipt-root" className="hidden print:block">
          <div id="coupon" className="w-[300px] bg-white p-3 text-[11px] text-black">
            <div className="mb-2 border-b-[1.5px] border-black pb-2 text-center font-black">
              <p className="text-[13px] uppercase">{brand.company_name || "HortaNet"}</p>
              {brand.cnpj && <p className="text-[9.5px]">CNPJ: {brand.cnpj}</p>}
              <p className="mt-1 text-[12px]">FECHAMENTO DE CAIXA</p>
              <p>{monthLabel(month).toUpperCase()}</p>
              <p>{filterAccount === "unassigned" ? "Sem conta vinculada" : accounts.find((a) => a.id === filterAccount)?.name ?? "Todas as contas"}</p>
              <p>Sem saldo inicial e transferências</p>
            </div>
            {([["Saldo anterior", c.anterior], ["(+) Entradas", c.entradas], ["(-) Saídas", c.saidas]] as const).map(([k, v]) => (
              <p key={k} className="flex justify-between font-bold"><span>{k}</span><span>{brl(v)}</span></p>
            ))}
            <p className="mt-1 flex justify-between border-t-2 border-black pt-1 text-[13px] font-black"><span>SALDO FINAL</span><span>{brl(c.final)}</span></p>
            {sections.map(([title, list]) => (
              <div key={title} className="mt-3">
                <p className="border-b border-black text-[9.5px] font-black uppercase">{title}</p>
                {list.length === 0 ? <p>Nenhum lançamento.</p> : list.map((i) => (
                  <p key={i.name} className="flex justify-between gap-2"><span>{i.name}</span><b>{brl(i.total)}</b></p>
                ))}
              </div>
            ))}
            <div className="mt-10 text-center"><div className="mb-1 border-t-[1.5px] border-black" /><p className="text-[9.5px] font-black uppercase">Assinatura do responsável</p></div>
            <p className="mt-4 text-center text-[8.5px]">Emitido em {new Date().toLocaleString("pt-BR")}</p>
          </div>
        </div>, document.body)}
      <Dialog open={showClosing} onOpenChange={setShowClosing}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Fechamento · {monthLabel(month)}</DialogTitle></DialogHeader>
          <div id="fechamento-caixa" className="space-y-4 text-sm">
            <p>{filterAccount === "unassigned" ? "Sem conta vinculada" : accounts.find((a) => a.id === filterAccount)?.name ?? "Todas as contas"} · Sem saldo inicial e transferências</p>
            <div className="space-y-1">
              {([["Saldo anterior", c.anterior], ["(+) Entradas", c.entradas], ["(−) Saídas", c.saidas]] as const).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3"><span>{k}</span><b>{brl(v)}</b></div>
              ))}
              <div className="flex justify-between gap-3 border-t pt-1 text-base"><span className="font-bold">(=) Saldo final</span><b className="text-heading">{brl(c.final)}</b></div>
            </div>
            {([["Entradas por forma", c.entradasPorForma], ["Saídas por forma", c.saidasPorForma], ["Despesas por categoria", c.saidasPorCategoria]] as const).map(([title, list]) => (
              <div key={title}>
                <p className="mb-1 text-xs font-bold uppercase text-muted-foreground">{title}</p>
                {list.length === 0 ? <p className="text-muted-foreground">Nenhum lançamento.</p> : list.map((i) => (
                  <div key={i.name} className="flex justify-between gap-3"><span className="min-w-0 truncate">{i.name}</span><b>{brl(i.total)}</b></div>
                ))}
              </div>
            ))}
            <p className="text-xs text-muted-foreground">O saldo final deste mês passa automaticamente como saldo anterior do próximo.</p>
          </div>
          <DialogFooter className="grid grid-cols-2 gap-2 sm:grid sm:space-x-0">
            <Button variant="highlight" disabled={pdfBusy} onClick={() => void exportPdf()}><FileText className="size-4" /> {pdfBusy ? "Gerando…" : "Gerar PDF (A4)"}</Button>
            <Button variant="outline" onClick={() => setThermal(true)}><Printer className="size-4" /> Imprimir 80 mm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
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
              <div><Label>Categoria</Label>{form.kind === "saida" ? (
                <select aria-label="Categoria" className={sel} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{cats?.map((c) => <option key={c.id}>{c.name}</option>)}</select>
              ) : <Input aria-label="Categoria" className="h-12" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />}</div>
              <AccountSelect accounts={accounts} value={accountId} onChange={setAccountId} />
              <div><Label>Descrição</Label><Input aria-label="Descrição" className="h-12" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            </div>
          )}
          <DialogFooter><Button className="h-12 w-full font-bold uppercase" onClick={() => void save()}>Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Confirm open={!!removing} title="Excluir lançamento?" action="Excluir"
        text={removing?.invoice_id ? "Esse lançamento está vinculado a uma fatura. Ao excluir, a entrada e o imposto retido são removidos juntos e a fatura volta para pendente." : "Esse lançamento será removido do caixa."}
        onCancel={() => setRemoving(null)} onConfirm={() => void remove()} />
    </div>
  );
}

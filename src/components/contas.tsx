import { useCallback, useEffect, useState } from "react";
import { getRouteApi } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { type Account, transferError, accountClosing } from "@/lib/accounts";
import { br, brl, today, monthBounds, monthLabel, shiftMonth } from "@/lib/financeiro";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
const sel = "h-12 w-full rounded-xl border bg-background px-3";
const card = "rounded-2xl bg-card p-4 shadow-sm";
export function useAccounts() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const reload = useCallback(async () => {
    const rows: Account[] = []; let offset = 0;
    while (true) {
      const { data, error } = await supabase.from("financial_accounts").select("id,name,kind,bank,opening_balance,opening_date,is_default").order("name").order("id").range(offset, offset + 199);
      if (error) { setFailed(true); setReady(true); toast.error("Não foi possível carregar as contas."); return; }
      if (!data?.length) break; rows.push(...data); offset += data.length;
    }
    setAccounts(rows); setFailed(false); setReady(true);
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  return { accounts, ready, failed, reload, defaultId: accounts.find((a) => a.is_default)?.id ?? accounts[0]?.id ?? "" };
}
export function AccountSelect({ accounts, value, onChange, label = "Conta" }: { accounts: Account[]; value: string; onChange: (value: string) => void; label?: string }) {
  return <div><Label>{label}</Label><select aria-label={label} className={sel} value={value} onChange={(e) => onChange(e.target.value)}><option value="">Escolha uma conta…</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>{!accounts.length && <p className="mt-1 text-xs text-muted-foreground">Cadastre uma conta na aba Contas para começar.</p>}</div>;
}
type Form = { id: string | null; name: string; kind: string; bank: string; opening: string; date: string; default: boolean };
type Line = { id: string; entry_date: string; description: string; amount: number; kind: string; transfer: boolean };
const route = getRouteApi("/financeiro");
export function Contas() {
  const { accounts, ready, failed, reload, defaultId } = useAccounts();
  const search = route.useSearch(); const navigate = route.useNavigate();
  const accountId = search.conta ?? ""; const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(search.mes ?? "") ? search.mes! : today().slice(0, 7); const page = Math.max(0, search.pagina ?? 0);
  const change = (values: { conta?: string; mes?: string; pagina?: number }) => void navigate({ search: (prev) => ({ ...prev, ...values }) });
  const [balances, setBalances] = useState<Record<string, number>>({});
  const [form, setForm] = useState<Form | null>(null); const [busy, setBusy] = useState(false);
  const [transfer, setTransfer] = useState<null | { source: string; destination: string; amount: string; date: string; description: string }>(null);
  const [lines, setLines] = useState<Line[]>([]); const [statementReady, setStatementReady] = useState(false);
  const [totals, setTotals] = useState({ anterior: 0, entradas: 0, saidas: 0, transferIn: 0, transferOut: 0 });
  const [version, setVersion] = useState(0); const [balanceReady, setBalanceReady] = useState(false);
  useEffect(() => { let live = true; setBalanceReady(false); void supabase.rpc("account_balances", { _until: today() }).then(({ data, error }) => { if (!live) return; if (error) { toast.error("Não foi possível carregar os saldos."); return; } setBalances(Object.fromEntries((data ?? []).map((b) => [b.id, Number(b.balance)]))); setBalanceReady(true); }); return () => { live = false; }; }, [accounts, version]);
  useEffect(() => {
    let live = true; setStatementReady(false); if (!accountId) return;
    const { start, end } = monthBounds(month); const previous = `${shiftMonth(month, -1)}-${new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1, 0).getDate()}`;
    void Promise.all([supabase.rpc("account_statement", { _account_id: accountId, _start: start, _end: end, _offset: page * 50 }), supabase.rpc("account_balances", { _until: previous }), supabase.rpc("account_month_totals", { _account_id: accountId, _start: start, _end: end })]).then(([r, b, t]) => {
      if (!live) return; if (r.error || b.error || t.error) { toast.error("Não foi possível carregar o extrato."); return; }
      const a = accounts.find((x) => x.id === accountId); const sum = t.data?.[0];
      const anterior = Number(b.data?.find((x) => x.id === accountId)?.balance ?? (a && a.opening_date <= end ? a.opening_balance : 0));
      setLines(r.data ?? []); setTotals({ anterior, entradas: Number(sum?.entradas ?? 0), saidas: Number(sum?.saidas ?? 0), transferIn: Number(sum?.transfer_in ?? 0), transferOut: Number(sum?.transfer_out ?? 0) }); setStatementReady(true);
    }); return () => { live = false; };
  }, [accountId, month, page, accounts, version]);
  const refresh = () => { setVersion((n) => n + 1); void reload(); };
  async function save() {
    if (!form || busy) return; const amount = Number(form.opening.replace(",", "."));
    if (!form.name.trim() || !form.date || !Number.isFinite(amount)) { toast.error("Confira o nome, saldo e data."); return; }
    setBusy(true); const { error } = await supabase.rpc("save_financial_account", { _id: form.id as string, _name: form.name, _kind: form.kind, _bank: form.bank, _opening_balance: amount, _opening_date: form.date, _is_default: form.default }); setBusy(false);
    if (error) { toast.error("Não foi possível salvar. O saldo inicial não pode mudar após movimentações."); return; } setForm(null); refresh(); toast.success("Conta salva!");
  }
  async function move() {
    if (!transfer || busy) return; const amount = Number(transfer.amount.replace(",", ".")); const errorMessage = transferError(transfer.source, transfer.destination, amount);
    if (errorMessage) { toast.error(errorMessage); return; }
    if (!transfer.date) { toast.error("Informe a data."); return; }
    setBusy(true); const { error } = await supabase.from("account_transfers").insert({ source_id: transfer.source, destination_id: transfer.destination, amount, transfer_date: transfer.date, description: transfer.description.trim() }); setBusy(false);
    if (error) { toast.error("Não foi possível transferir. Confira as contas e a data do saldo inicial."); return; } setTransfer(null); refresh(); toast.success("Transferência registrada!");
  }
  async function remove(line: Line) {
    if (busy || !line.transfer || !confirm("Excluir a transferência? Os dois lados serão desfeitos juntos.")) return;
    setBusy(true); const { error, data } = await supabase.from("account_transfers").delete().eq("id", line.id).select("id"); setBusy(false);
    if (error || !data?.length) toast.error("Não foi possível excluir a transferência."); else { toast.success("Transferência desfeita nas duas contas."); refresh(); }
  }
  return <div className="space-y-4">
    <div className="grid grid-cols-2 gap-2"><Button className="h-12" onClick={() => setForm({ id: null, name: "", kind: "cash", bank: "", opening: "0", date: today(), default: !accounts.length })}>Nova conta</Button><Button variant="outline" className="h-12" disabled={accounts.length < 2 || failed} onClick={() => setTransfer({ source: defaultId, destination: "", amount: "", date: today(), description: "" })}>Transferir</Button></div>
    <div className={card}><p className="text-xs font-bold uppercase text-muted-foreground">Total nas contas — hoje</p><p className="text-2xl font-black text-heading">{balanceReady ? brl(Object.values(balances).reduce((s, b) => s + b, 0)) : "Carregando…"}</p><p className="mt-1 text-xs text-muted-foreground">Lançamentos antigos sem conta não entram neste total. Transferir não gera receita nem despesa.</p></div>
    {!ready && <p>Carregando contas…</p>}{failed && <Button variant="outline" onClick={() => void reload()}>Tentar novamente</Button>}
    {ready && !failed && !accounts.length && <p className={card}>Cadastre Dinheiro em mãos e suas contas bancárias, informando o saldo real na data de início.</p>}
    <div className="grid gap-3 sm:grid-cols-2">{accounts.map((a) => <div key={a.id} className={card}><p className="font-bold wrap-anywhere">{a.name}{a.is_default && " · Padrão"}</p><p className="text-xs text-muted-foreground">{a.kind === "cash" ? "Dinheiro em mãos" : a.bank || "Conta bancária"}</p><p className="my-2 text-xl font-black">{balanceReady ? brl(balances[a.id] ?? 0) : "Carregando…"}</p><div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => change({ conta: a.id, pagina: 0 })}>Extrato</Button><Button variant="outline" size="sm" onClick={() => setForm({ id: a.id, name: a.name, kind: a.kind, bank: a.bank, opening: String(a.opening_balance), date: a.opening_date, default: a.is_default })}>Editar</Button></div></div>)}</div>
    {accountId && <section className={`${card} space-y-3`}><h2 className="text-lg font-bold">Extrato da conta</h2><AccountSelect accounts={accounts} value={accountId} onChange={(conta) => change({ conta, pagina: 0 })} /><div><Label>Mês do extrato</Label><Input aria-label="Mês do extrato" type="month" value={month} onChange={(e) => change({ mes: e.target.value, pagina: 0 })} /></div><p className="text-sm">{monthLabel(month)}</p>
      {statementReady ? <><div className="grid grid-cols-2 gap-2 text-sm">{[["Saldo anterior / inicial", totals.anterior], ["Entradas", totals.entradas], ["Saídas", totals.saidas], ["Transferências recebidas", totals.transferIn], ["Transferências enviadas", totals.transferOut], ["Saldo final", accountClosing(totals.anterior, totals.entradas, totals.saidas, totals.transferIn, totals.transferOut)]].map(([label, value]) => <div key={String(label)} className="rounded-lg bg-muted p-2"><p>{label}</p><b>{brl(Number(value))}</b></div>)}</div>
      {lines.length === 0 && <p>Nenhuma movimentação nesta página.</p>}{lines.map((line) => <div key={`${line.transfer}-${line.id}`} className="border-t py-3"><p className="wrap-anywhere text-sm">{line.description || "Lançamento"}</p><div className="flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{br(line.entry_date)}</span><b className={line.kind === "entrada" ? "text-primary" : "text-destructive"}>{line.kind === "entrada" ? "+" : "−"} {brl(line.amount)}</b>{line.transfer && <Button variant="outline" size="sm" disabled={busy} onClick={() => void remove(line)}>Excluir transferência</Button>}</div></div>)}<div className="flex justify-between"><Button variant="outline" disabled={page === 0} onClick={() => change({ pagina: page - 1 })}>Anterior</Button><Button variant="outline" disabled={lines.length < 50} onClick={() => change({ pagina: page + 1 })}>Próxima</Button></div></> : <p>Carregando extrato…</p>}
    </section>}
    <Dialog open={!!form} onOpenChange={(open) => { if (!open && !busy) setForm(null); }}><DialogContent><DialogHeader><DialogTitle>{form?.id ? "Editar conta" : "Nova conta"}</DialogTitle></DialogHeader>{form && <div className="space-y-3"><div><Label>Nome da conta</Label><Input aria-label="Nome da conta" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div><div><Label>Tipo de conta</Label><select aria-label="Tipo de conta" className={sel} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}><option value="cash">Dinheiro em mãos</option><option value="bank">Conta bancária</option></select></div>{form.kind === "bank" && <div><Label>Banco (opcional)</Label><Input aria-label="Banco (opcional)" value={form.bank} onChange={(e) => setForm({ ...form, bank: e.target.value })} /></div>}<div><Label>Saldo inicial (R$)</Label><Input aria-label="Saldo inicial (R$)" inputMode="decimal" value={form.opening} onChange={(e) => setForm({ ...form, opening: e.target.value })} /></div><div><Label>Data do saldo inicial</Label><Input aria-label="Data do saldo inicial" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div><label className="flex gap-2"><input type="checkbox" checked={form.default} onChange={(e) => setForm({ ...form, default: e.target.checked })} />Conta padrão</label><p className="text-xs text-muted-foreground">Movimentações começam nesta data. Após movimentar, o saldo inicial não pode ser alterado.</p></div>}<DialogFooter><Button disabled={busy} onClick={() => void save()}>{busy ? "Salvando…" : "Salvar conta"}</Button></DialogFooter></DialogContent></Dialog>
    <Dialog open={!!transfer} onOpenChange={(open) => { if (!open && !busy) setTransfer(null); }}><DialogContent><DialogHeader><DialogTitle>Transferência entre contas</DialogTitle></DialogHeader>{transfer && <div className="space-y-3"><AccountSelect label="Conta de origem" accounts={accounts} value={transfer.source} onChange={(source) => setTransfer({ ...transfer, source })} /><AccountSelect label="Conta de destino" accounts={accounts} value={transfer.destination} onChange={(destination) => setTransfer({ ...transfer, destination })} /><div><Label>Valor da transferência (R$)</Label><Input aria-label="Valor da transferência (R$)" inputMode="decimal" value={transfer.amount} onChange={(e) => setTransfer({ ...transfer, amount: e.target.value })} /></div><div><Label>Data da transferência</Label><Input aria-label="Data da transferência" type="date" value={transfer.date} onChange={(e) => setTransfer({ ...transfer, date: e.target.value })} /></div><div><Label>Observação</Label><Input aria-label="Observação" value={transfer.description} onChange={(e) => setTransfer({ ...transfer, description: e.target.value })} /></div><p className="text-sm text-muted-foreground">O valor sai da origem e entra no destino, sem alterar o total geral.</p></div>}<DialogFooter><Button disabled={busy} onClick={() => void move()}>{busy ? "Transferindo…" : "Confirmar transferência"}</Button></DialogFooter></DialogContent></Dialog>
  </div>;
}

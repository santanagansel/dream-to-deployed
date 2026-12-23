import { supabase } from "@/integrations/supabase/client";
import { type Account, accountClosing } from "@/lib/accounts";
import { br, brl, today } from "@/lib/financeiro";
import type { ReportDoc } from "@/lib/report-pdf";

export type AccountSummary = { id: string; name: string; anterior: number; entradas: number; saidas: number; transferIn: number; transferOut: number };
export type AccountLine = { id: string; accountId: string; entry_date: string; description: string; amount: number; kind: string; transfer: boolean };
export type AccountReport = Omit<ReportDoc, "title" | "filters"> & { accounts: Account[] };

/** Advances by received rows: a server cap below the requested page size must not truncate exports. */
export async function allAccountRows<T>(fetchPage: (offset: number) => Promise<T[]>): Promise<T[]> {
  const rows: T[] = [];
  while (true) {
    const page = await fetchPage(rows.length);
    if (!page.length) return rows;
    rows.push(...page);
  }
}

export function accountReportTable(mode: "movimentacao" | "saldos", summaries: AccountSummary[], lines: AccountLine[]): Omit<AccountReport, "accounts"> {
  const total = summaries.reduce((t, a) => ({ anterior: t.anterior + a.anterior, entradas: t.entradas + a.entradas, saidas: t.saidas + a.saidas, transferIn: t.transferIn + a.transferIn, transferOut: t.transferOut + a.transferOut }), { anterior: 0, entradas: 0, saidas: 0, transferIn: 0, transferOut: 0 });
  const final = (a: typeof total) => accountClosing(a.anterior, a.entradas, a.saidas, a.transferIn, a.transferOut);
  const kpis = [{ label: "Saldo anterior / inicial", value: brl(total.anterior) }, { label: "Movimento líquido", value: brl(final(total) - total.anterior) }, { label: "Saldo final", value: brl(final(total)) }];
  if (mode === "saldos") return {
    kpis, head: ["Conta", "Saldo anterior / inicial", "Entradas", "Saídas", "Transf. recebidas", "Transf. enviadas", "Saldo final"], align: ["left", "right", "right", "right", "right", "right", "right"],
    rows: summaries.map((a) => [a.name, brl(a.anterior), brl(a.entradas), brl(a.saidas), brl(a.transferIn), brl(a.transferOut), brl(final(a))]),
    foot: ["Total geral", brl(total.anterior), brl(total.entradas), brl(total.saidas), brl(total.transferIn), brl(total.transferOut), brl(final(total))],
  };
  const names = new Map(summaries.map((a) => [a.id, a.name]));
  const ordered = [...lines].sort((a, b) => a.entry_date.localeCompare(b.entry_date) || a.id.localeCompare(b.id) || a.accountId.localeCompare(b.accountId));
  return {
    kpis, head: ["Data", "Conta", "Descrição", "Tipo", "Entrada", "Saída"], align: ["center", "left", "left", "left", "right", "right"],
    rows: ordered.map((r) => [br(r.entry_date), names.get(r.accountId) ?? "—", r.description || "—", r.transfer ? (r.kind === "entrada" ? "Transferência recebida" : "Transferência enviada") : (r.kind === "entrada" ? "Entrada" : "Saída"), r.kind === "entrada" ? brl(Number(r.amount)) : "—", r.kind === "saida" ? brl(Number(r.amount)) : "—"]),
    foot: ["", "", "Total movimentado (inclui transferências)", "", brl(total.entradas + total.transferIn), brl(total.saidas + total.transferOut)],
  };
}

export async function loadAccountReport(mode: "movimentacao" | "saldos", start: string, end: string, accountId: string): Promise<AccountReport> {
  const until = end || today();
  if (start && start > until) throw new Error("A data inicial deve ser anterior ou igual à data final.");
  const accounts = await allAccountRows<Account>(async (offset) => {
    const { data, error } = await supabase.from("financial_accounts").select("id,name,kind,bank,opening_balance,opening_date,is_default").order("name").order("id").range(offset, offset + 199);
    if (error) throw error;
    return data ?? [];
  });
  if (accountId && !accounts.some((a) => a.id === accountId)) throw new Error("A conta selecionada não está disponível.");
  const selected = accounts.filter((a) => (!accountId || a.id === accountId) && a.opening_date <= until);
  let previousBalances: { id: string; balance: number }[] = [];
  if (start) {
    const previous = new Date(`${start}T12:00:00Z`); previous.setUTCDate(previous.getUTCDate() - 1);
    const date = previous.toISOString().slice(0, 10);
    previousBalances = await allAccountRows(async (offset) => {
      const { data, error } = await supabase.rpc("account_balances", { _until: date }).order("id").range(offset, offset + 199);
      if (error) throw error;
      return data ?? [];
    });
  }
  const summaries: AccountSummary[] = []; const lines: AccountLine[] = [];
  for (const account of selected) {
    const from = start || account.opening_date;
    const { data, error } = await supabase.rpc("account_month_totals", { _account_id: account.id, _start: from, _end: until });
    if (error) throw error;
    const t = data?.[0];
    if (!t) throw new Error("Não foi possível carregar os totais da conta.");
    summaries.push({ id: account.id, name: account.name, anterior: Number(previousBalances.find((b) => b.id === account.id)?.balance ?? account.opening_balance), entradas: Number(t.entradas), saidas: Number(t.saidas), transferIn: Number(t.transfer_in), transferOut: Number(t.transfer_out) });
    if (mode === "movimentacao") {
      const entries = await allAccountRows(async (offset) => {
        const { data: page, error: pageError } = await supabase.rpc("account_statement", { _account_id: account.id, _start: from, _end: until, _offset: offset });
        if (pageError) throw pageError;
        return page ?? [];
      });
      lines.push(...entries.map((r) => ({ ...r, accountId: account.id })));
    }
  }
  return { ...accountReportTable(mode, summaries, lines), accounts };
}
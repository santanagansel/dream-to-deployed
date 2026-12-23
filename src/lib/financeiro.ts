export type CashEntry = { account_id?: string | null; id: string; kind: "entrada" | "saida" | string; amount: number; entry_date: string; method: string; category: string; description: string; invoice_id: string | null };
export type InvoiceItem = { product_name: string; quantity: number; unit_price: number; unit?: string };

export const brl = (n: number) => `R$ ${Number(n).toFixed(2).replace(".", ",")}`;
export const br = (d: string | null) => (d ? d.split("-").reverse().join("/") : "");
export const invNo = (n: number | null) => `#${String(n ?? 0).padStart(6, "0")}`;

/** Faturas recebidas só podem ser removidas após estornar o recebimento. */
export const canDeleteInvoice = (status: string) => status === "pendente";

/** Saldo do caixa: entradas menos saídas. */
export function cashTotals(rows: Pick<CashEntry, "kind" | "amount">[]) {
  let entradas = 0, saidas = 0;
  for (const r of rows) {
    if (r.kind === "entrada") entradas += Number(r.amount);
    else if (r.kind === "saida") saidas += Number(r.amount);
  }
  const round = (n: number) => Math.round(n * 100) / 100;
  return { entradas: round(entradas), saidas: round(saidas), saldo: round(entradas - saidas) };
}

/** Itens da fatura somados por produto + preço unitário (como no sistema original). */
export function consolidateItems(items: InvoiceItem[]): InvoiceItem[] {
  const map = new Map<string, InvoiceItem>();
  for (const i of items) {
    const key = `${i.product_name}|${Number(i.unit_price)}|${i.unit ?? ""}`;
    const cur = map.get(key);
    if (cur) cur.quantity = Math.round((cur.quantity + Number(i.quantity)) * 1000) / 1000;
    else map.set(key, { ...i, quantity: Number(i.quantity), unit_price: Number(i.unit_price) });
  }
  return [...map.values()].sort((a, b) => a.product_name.localeCompare(b.product_name));
}

export const today = () => new Date().toLocaleDateString("en-CA");

export type BillableItem = { id: string; subtotal: number; invoice_id: string | null };
export type BillableDelivery<I extends BillableItem = BillableItem> = { id: string; delivery_items: I[] };

/** Só produtos ainda não faturados; entregas sem nenhum pendente saem da lista. */
export function pendingDeliveries<I extends BillableItem, D extends BillableDelivery<I>>(rows: D[]): D[] {
  return rows
    .map((d) => ({ ...d, delivery_items: d.delivery_items.filter((i) => !i.invoice_id) }))
    .filter((d) => d.delivery_items.length > 0);
}

/** Soma dos produtos marcados. */
export function pickedTotal(items: Pick<BillableItem, "id" | "subtotal">[], picked: Set<string>) {
  return Math.round(items.filter((i) => picked.has(i.id)).reduce((a, i) => a + Number(i.subtotal), 0) * 100) / 100;
}

/** Uma entrega pode ser excluída só se nenhum produto dela estiver em fatura. */
export const isInvoiced = (items: { invoice_id?: string | null }[]) => items.some((i) => Boolean(i.invoice_id));

export type BillingStatus = "Em aberto" | "Parcial" | "Faturado" | "Pago";

/** Situação da entrega pelos produtos: nenhum faturado, parte, todos faturados, todos pagos. */
export function deliveryBillingStatus(items: { invoices?: { status: string } | null }[]): BillingStatus {
  const billed = items.filter((i) => i.invoices);
  if (!billed.length) return "Em aberto";
  if (billed.length < items.length) return "Parcial";
  return billed.every((i) => i.invoices?.status === "pago") ? "Pago" : "Faturado";
}

export const DEFAULT_EXPENSE_CATEGORIES = ["Combustível", "Manutenção de Veículo", "Embalagens", "Sementes/Mudas", "Adubos/Insumos", "Retirada/Pró-labore", "Impostos", "Outros"];

/** Trims/collapses spaces; returns "" when blank or when it duplicates an existing name (case/accents ignored). */
export function cleanCategoryName(name: string, existing: string[]): string {
  const n = name.trim().replace(/\s+/g, " ");
  const key = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  return !n || existing.some((e) => key(e) === key(n)) ? "" : n;
}

/** Primeiro e último dia do mês "AAAA-MM" (datas locais AAAA-MM-DD). */
export function monthBounds(ym: string) {
  const [y, m] = ym.split("-").map(Number) as [number, number];
  const last = new Date(y, m, 0).getDate();
  const mm = String(m).padStart(2, "0");
  return { start: `${y}-${mm}-01`, end: `${y}-${mm}-${String(last).padStart(2, "0")}` };
}

/** Soma/subtrai meses de "AAAA-MM". */
export function shiftMonth(ym: string, delta: number) {
  const [y, m] = ym.split("-").map(Number) as [number, number];
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export const MONTHS_PT = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
export const monthLabel = (ym: string) => { const [y, m] = ym.split("-"); return `${MONTHS_PT[Number(m) - 1]} / ${y}`; };

/** Fechamento do mês: saldo anterior (tudo antes do mês) + entradas − saídas do mês, com resumo por forma e categoria. */
export function monthClosing(before: Pick<CashEntry, "kind" | "amount">[], month: Pick<CashEntry, "kind" | "amount" | "method" | "category">[]) {
  const round = (n: number) => Math.round(n * 100) / 100;
  const anterior = cashTotals(before).saldo;
  const t = cashTotals(month);
  const group = (kind: string, key: "method" | "category") => {
    const map = new Map<string, number>();
    for (const r of month) if (r.kind === kind) map.set(r[key], round((map.get(r[key]) ?? 0) + Number(r.amount)));
    return [...map.entries()].map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total);
  };
  return {
    anterior, entradas: t.entradas, saidas: t.saidas, final: round(anterior + t.saldo),
    entradasPorForma: group("entrada", "method"), saidasPorForma: group("saida", "method"), saidasPorCategoria: group("saida", "category"),
  };
}

/** Typed money ("45,90" or "45.90") as a positive value in reais; null when empty, zero or invalid. */
export function parseAmount(text: string): number | null {
  const n = Number(text.trim().replace(",", "."));
  return text.trim() !== "" && Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}

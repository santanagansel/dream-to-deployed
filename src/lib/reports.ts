const r2 = (n: number) => Math.round(n * 100) / 100;

/** Soma `value` (e `qty`, se houver) agrupando pela chave. Ordena pelo maior valor. */
export function groupSum<T>(rows: T[], key: (r: T) => string, value: (r: T) => number, qty?: (r: T) => number) {
  const m = new Map<string, { key: string; total: number; qty: number }>();
  for (const r of rows) {
    const k = key(r);
    const cur = m.get(k) ?? { key: k, total: 0, qty: 0 };
    cur.total = r2(cur.total + Number(value(r)));
    if (qty) cur.qty = Math.round((cur.qty + Number(qty(r))) * 1000) / 1000;
    m.set(k, cur);
  }
  return [...m.values()].sort((a, b) => b.total - a.total || a.key.localeCompare(b.key));
}

/** Mantém só as linhas do rótulo escolhido (grupo da escola, categoria do produto); vazio mantém todas. */
export const filterByLabel = <T,>(rows: T[], label: string, get: (r: T) => string | null | undefined) =>
  label ? rows.filter((r) => get(r) === label) : rows;
/** Rótulos distintos em ordem alfabética, para o seletor do filtro. */
export const labelOptions = <T,>(rows: T[], get: (r: T) => string | null | undefined) =>
  [...new Set(rows.map(get).filter((n): n is string => !!n))].sort((a, b) => a.localeCompare(b));

/** Despesas analíticas: uma linha por lançamento em ordem de data, opcionalmente só de uma categoria. */
export function expenseDetail<T extends { entry_date: string; category: string; amount: number }>(rows: T[], category = "") {
  const list = rows.filter((r) => !category || r.category === category).sort((a, b) => a.entry_date.localeCompare(b.entry_date));
  const total = r2(list.reduce((s, r) => s + Number(r.amount), 0));
  return { list, total, average: list.length ? r2(total / list.length) : 0 };
}

/** Fechamento (lucro real): vendas entregues − custo dos produtos − despesas do caixa. */
export function closing(input: { sales: number; cost: number; expenses: number }) {
  const gross = r2(input.sales - input.cost);
  return { sales: r2(input.sales), cost: r2(input.cost), gross, expenses: r2(input.expenses), profit: r2(gross - input.expenses) };
}

/** Lucro por chave (produto ou escola): venda − custo dos produtos; margem sobre a venda. Ordena pelo maior lucro. */
export function profitBy<T>(rows: T[], key: (r: T) => string, sale: (r: T) => number, cost: (r: T) => number, qty: (r: T) => number, group: (r: T) => string) {
  const m = new Map<string, { key: string; sales: number; cost: number; qty: number; groups: Set<string> }>();
  for (const r of rows) {
    const k = key(r);
    const cur = m.get(k) ?? { key: k, sales: 0, cost: 0, qty: 0, groups: new Set<string>() };
    cur.sales += Number(sale(r)); cur.cost += Number(cost(r)); cur.qty += Number(qty(r)); cur.groups.add(group(r));
    m.set(k, cur);
  }
  return [...m.values()].map((x) => profitLine({ key: x.key, sales: x.sales, cost: x.cost, qty: Math.round(x.qty * 1000) / 1000, count: x.groups.size }))
    .sort((a, b) => b.profit - a.profit || a.key.localeCompare(b.key));
}
/** Uma linha de lucro: lucro = venda − custo; margem = lucro ÷ venda (0 sem venda). */
export function profitLine<T extends { sales: number; cost: number }>(x: T) {
  const sales = r2(x.sales), cost = r2(x.cost), profit = r2(sales - cost);
  return { ...x, sales, cost, profit, margin: sales > 0 ? Math.round((profit / sales) * 1000) / 10 : 0 };
}

export const LOW_STOCK = 5;
export const isLowStock = (stock: number) => Number(stock) <= LOW_STOCK;

export type Preset = "hoje" | "semana" | "mes" | "anterior";
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** Período rápido (semana começa na segunda). */
export function presetRange(p: Preset, today = new Date()): { start: string; end: string } {
  const t = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (p === "hoje") return { start: iso(t), end: iso(t) };
  if (p === "semana") { const s = new Date(t); s.setDate(t.getDate() - ((t.getDay() + 6) % 7)); return { start: iso(s), end: iso(t) }; }
  if (p === "mes") return { start: iso(new Date(t.getFullYear(), t.getMonth(), 1)), end: iso(t) };
  return { start: iso(new Date(t.getFullYear(), t.getMonth() - 1, 1)), end: iso(new Date(t.getFullYear(), t.getMonth(), 0)) };
}

/** Percentual consumido de um item de contrato (0 quando não há quantidade contratada). */
export const consumedPct = (contracted: number, delivered: number) => contracted > 0 ? Math.round((delivered / contracted) * 1000) / 10 : 0;
/** Participação percentual de um valor no total. */
export const sharePct = (value: number, total: number) => total > 0 ? Math.round((value / total) * 1000) / 10 : 0;

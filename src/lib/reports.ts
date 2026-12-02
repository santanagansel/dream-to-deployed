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

/** Fechamento (lucro real): vendas entregues − custo dos produtos − despesas do caixa. */
export function closing(input: { sales: number; cost: number; expenses: number }) {
  const gross = r2(input.sales - input.cost);
  return { sales: r2(input.sales), cost: r2(input.cost), gross, expenses: r2(input.expenses), profit: r2(gross - input.expenses) };
}

export const LOW_STOCK = 5;
export const isLowStock = (stock: number) => Number(stock) <= LOW_STOCK;

export type CashEntry = { id: string; kind: "entrada" | "saida" | string; amount: number; entry_date: string; method: string; category: string; description: string; invoice_id: string | null };
export type InvoiceItem = { product_name: string; quantity: number; unit_price: number; unit?: string };

export const brl = (n: number) => `R$ ${Number(n).toFixed(2).replace(".", ",")}`;
export const br = (d: string | null) => (d ? d.split("-").reverse().join("/") : "");
export const invNo = (n: number | null) => `#${String(n ?? 0).padStart(6, "0")}`;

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

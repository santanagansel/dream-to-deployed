export type ContractLine = { product_id: string; price: number; contracted_qty: number };
export type Prod = { id: string; name: string; sale_price: number; unit: string };

/** Products offered for a school: only contracted ones (with contract price); all products when the school has no contract. */
export function productsForSchool<P extends Prod>(products: P[], contract: ContractLine[]): (P & { price: number; contracted: number | null })[] {
  if (!contract.length) return products.map((p) => ({ ...p, price: Number(p.sale_price), contracted: null }));
  const byId = new Map(contract.map((c) => [c.product_id, c]));
  return products.filter((p) => byId.has(p.id)).map((p) => {
    const c = byId.get(p.id)!;
    return { ...p, price: Number(c.price), contracted: Number(c.contracted_qty) };
  });
}

/** Sum delivered quantity per product. */
export function deliveredByProduct(items: { product_id: string | null; quantity: number }[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const i of items) if (i.product_id) out[i.product_id] = (out[i.product_id] ?? 0) + Number(i.quantity);
  return out;
}

/** Remaining contract balance after deliveries and items already in the cart; null when there is no quantity limit. */
export function remainingQty(contracted: number | null, delivered: number, inCart = 0): number | null {
  if (contracted == null || contracted <= 0) return null;
  return Math.round((contracted - delivered - inCart) * 1000) / 1000;
}

export function exceedsContract(remaining: number | null, qty: number): boolean {
  return remaining != null && qty > remaining;
}

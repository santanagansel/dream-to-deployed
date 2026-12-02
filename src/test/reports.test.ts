import { describe, expect, it } from "vitest";
import { closing, groupSum, isLowStock } from "@/lib/reports";

describe("relatórios", () => {
  it("agrupa e soma por chave", () => {
    const g = groupSum([{ k: "A", v: 10, q: 1 }, { k: "B", v: 5, q: 2 }, { k: "A", v: 2.5, q: 0.5 }], (r) => r.k, (r) => r.v, (r) => r.q);
    expect(g).toEqual([{ key: "A", total: 12.5, qty: 1.5 }, { key: "B", total: 5, qty: 2 }]);
  });
  it("lucro = vendas − custo − despesas", () => {
    expect(closing({ sales: 1000, cost: 400, expenses: 150.5 })).toEqual({ sales: 1000, cost: 400, gross: 600, expenses: 150.5, profit: 449.5 });
  });
  it("estoque baixo com 5 ou menos", () => {
    expect(isLowStock(5)).toBe(true);
    expect(isLowStock(5.1)).toBe(false);
  });
});

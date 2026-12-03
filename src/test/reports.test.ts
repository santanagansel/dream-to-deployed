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

import { presetRange, consumedPct, sharePct } from "@/lib/reports";
describe("períodos rápidos e percentuais", () => {
  const d = new Date(2026, 11, 3); // quinta 03/12/2026
  it("hoje, semana, mês e mês anterior", () => {
    expect(presetRange("hoje", d)).toEqual({ start: "2026-12-03", end: "2026-12-03" });
    expect(presetRange("semana", d)).toEqual({ start: "2026-11-30", end: "2026-12-03" });
    expect(presetRange("mes", d)).toEqual({ start: "2026-12-01", end: "2026-12-03" });
    expect(presetRange("anterior", d)).toEqual({ start: "2026-11-01", end: "2026-11-30" });
  });
  it("percentuais", () => {
    expect(consumedPct(100, 25)).toBe(25);
    expect(consumedPct(0, 5)).toBe(0);
    expect(sharePct(1, 3)).toBe(33.3);
  });
});

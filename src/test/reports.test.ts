import { describe, expect, it } from "vitest";
import { closing, groupSum, isLowStock, profitBy } from "@/lib/reports";

describe("relatórios", () => {
  it("agrupa e soma por chave", () => {
    const g = groupSum([{ k: "A", v: 10, q: 1 }, { k: "B", v: 5, q: 2 }, { k: "A", v: 2.5, q: 0.5 }], (r) => r.k, (r) => r.v, (r) => r.q);
    expect(g).toEqual([{ key: "A", total: 12.5, qty: 1.5 }, { key: "B", total: 5, qty: 2 }]);
  });
  it("lucro = vendas − custo − despesas", () => {
    expect(closing({ sales: 1000, cost: 400, expenses: 150.5 })).toEqual({ sales: 1000, cost: 400, gross: 600, expenses: 150.5, profit: 449.5 });
  });
  it("lucro por escola = entregue − custo dos produtos, com margem", () => {
    const items = [
      { school: "Escola X", delivery: "d1", subtotal: 6000, cost: 3700, qty: 10 },
      { school: "Escola X", delivery: "d2", subtotal: 4000, cost: 2500, qty: 5 },
      { school: "Escola Y", delivery: "d3", subtotal: 1000, cost: 900, qty: 2 },
    ];
    const g = profitBy(items, (i) => i.school, (i) => i.subtotal, (i) => i.cost, (i) => i.qty, (i) => i.delivery);
    expect(g).toEqual([
      { key: "Escola X", sales: 10000, cost: 6200, profit: 3800, margin: 38, qty: 15, count: 2 },
      { key: "Escola Y", sales: 1000, cost: 900, profit: 100, margin: 10, qty: 2, count: 1 },
    ]);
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

import { expenseDetail } from "@/lib/reports";
describe("despesas analíticas", () => {
  const rows = [
    { entry_date: "2026-12-05", category: "Pedágio", amount: 12.5 },
    { entry_date: "2026-12-02", category: "Combustível", amount: 150 },
    { entry_date: "2026-12-04", category: "Combustível", amount: 80.1 },
  ];
  it("lista cada lançamento em ordem de data, com total e média", () => {
    const d = expenseDetail(rows);
    expect(d.list.map((r) => r.entry_date)).toEqual(["2026-12-02", "2026-12-04", "2026-12-05"]);
    expect(d.total).toBe(242.6);
    expect(d.average).toBe(80.87);
  });
  it("filtra uma categoria", () => {
    const d = expenseDetail(rows, "Combustível");
    expect(d.list).toHaveLength(2);
    expect(d.total).toBe(230.1);
  });
  it("sem lançamentos não divide por zero", () => {
    expect(expenseDetail([], "Pedágio")).toEqual({ list: [], total: 0, average: 0 });
  });
});

import { filterByLabel, labelOptions } from "@/lib/reports";
describe("filtro de grupo ou categoria nos cadastros", () => {
  const schools = [{ n: "A", g: "Municipal" }, { n: "B", g: "Estadual" }, { n: "C", g: null }, { n: "D", g: "Municipal" }];
  it("mostra só as escolas do grupo escolhido", () => {
    expect(filterByLabel(schools, "Municipal", (s) => s.g).map((s) => s.n)).toEqual(["A", "D"]);
  });
  it("sem escolha mostra todas, inclusive as sem grupo", () => {
    expect(filterByLabel(schools, "", (s) => s.g)).toHaveLength(4);
  });
  it("lista as opções sem repetir e em ordem", () => {
    expect(labelOptions(schools, (s) => s.g)).toEqual(["Estadual", "Municipal"]);
  });
});

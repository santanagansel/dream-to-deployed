import { describe, expect, it } from "vitest";
import { cashTotals, consolidateItems } from "@/lib/financeiro";

describe("financeiro", () => {
  it("saldo = entradas - saídas", () => {
    expect(cashTotals([{ kind: "entrada", amount: 100.1 }, { kind: "entrada", amount: 50 }, { kind: "saida", amount: 30.05 }]))
      .toEqual({ entradas: 150.1, saidas: 30.05, saldo: 120.05 });
  });
  it("soma o mesmo produto com o mesmo preço numa linha só da fatura", () => {
    const r = consolidateItems([
      { product_name: "Tomate", quantity: 2, unit_price: 5, unit: "KG" },
      { product_name: "Alface", quantity: 1, unit_price: 3, unit: "UN" },
      { product_name: "Tomate", quantity: 1.5, unit_price: 5, unit: "KG" },
      { product_name: "Tomate", quantity: 1, unit_price: 6, unit: "KG" },
    ]);
    expect(r).toHaveLength(3);
    expect(r.find((i) => i.unit_price === 5)?.quantity).toBe(3.5);
  });
});

import { describe, expect, it } from "vitest";
import { canDeleteInvoice, cashTotals, consolidateItems } from "@/lib/financeiro";

describe("financeiro", () => {
  it("impede excluir fatura recebida e permite excluir a pendente", () => {
    expect(canDeleteInvoice("pago")).toBe(false);
    expect(canDeleteInvoice("pendente")).toBe(true);
    expect(canDeleteInvoice("desconhecido")).toBe(false);
  });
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

import { isInvoiced, pendingDeliveries, pickedTotal } from "@/lib/financeiro";

describe("faturamento por produto", () => {
  const rows = [
    { id: "d1", delivery_items: [{ id: "a", subtotal: 40, invoice_id: null }, { id: "b", subtotal: 10, invoice_id: "f1" }] },
    { id: "d2", delivery_items: [{ id: "c", subtotal: 5, invoice_id: "f1" }] },
  ];
  it("produtos desmarcados/não faturados continuam pendentes; entregas totalmente faturadas somem", () => {
    const p = pendingDeliveries(rows);
    expect(p.map((d) => d.id)).toEqual(["d1"]);
    expect(p[0]!.delivery_items.map((i) => i.id)).toEqual(["a"]);
  });
  it("total soma só os produtos marcados", () => {
    expect(pickedTotal([{ id: "a", subtotal: 40 }, { id: "b", subtotal: 10.5 }], new Set(["b"]))).toBe(10.5);
  });
  it("entrega com produto faturado fica bloqueada para exclusão", () => {
    expect(isInvoiced(rows[0]!.delivery_items)).toBe(true);
    expect(isInvoiced([{ invoice_id: null }])).toBe(false);
  });
});

import { cleanCategoryName } from "@/lib/financeiro";
describe("cleanCategoryName", () => {
  it("rejeita nome duplicado ignorando acento e maiúsculas", () => {
    expect(cleanCategoryName("combustivel", ["Combustível"])).toBe("");
    expect(cleanCategoryName("   ", [])).toBe("");
    expect(cleanCategoryName("  Frete   extra ", ["Combustível"])).toBe("Frete extra");
  });
});

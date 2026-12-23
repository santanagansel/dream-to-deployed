import { describe, expect, it } from "vitest";
import { invoiceRetention } from "@/lib/invoice-retention";

describe("retenção da fatura", () => {
  it("100 reais com 10% gera 10 de imposto e 90 líquidos", () => {
    expect(invoiceRetention(100, "percent", "10")).toEqual({ value: 10, amount: 10, net: 90, error: "" });
  });
  it("100 reais com retenção de 10 reais gera 90 líquidos", () => {
    expect(invoiceRetention(100, "amount", "10").net).toBe(90);
  });
  it("campo opcional vazio mantém o recebimento integral", () => {
    expect(invoiceRetention(100, "percent", "")).toEqual({ value: 0, amount: 0, net: 100, error: "" });
  });
  it("aceita vírgula decimal e arredonda o imposto a centavos", () => {
    expect(invoiceRetention(99.99, "percent", "10,5").amount).toBe(10.5);
    expect(invoiceRetention(100, "amount", "0,005").amount).toBe(0.01);
  });
  it("rejeita negativo, inválido, percentual total ou retenção igual à fatura", () => {
    for (const [mode, input] of [["amount", "-1"], ["amount", "abc"], ["percent", "100"], ["amount", "100"], ["amount", "Infinity"]] as const) {
      expect(invoiceRetention(100, mode, input).error).not.toBe("");
    }
  });
});
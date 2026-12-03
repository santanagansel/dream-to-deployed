import { describe, expect, it } from "vitest";
import { deliveryBillingStatus } from "@/lib/financeiro";

const pend = { invoices: { status: "pendente" } }, pago = { invoices: { status: "pago" } }, livre = { invoices: null };
describe("situação da entrega", () => {
  it("em aberto sem itens faturados", () => expect(deliveryBillingStatus([livre, livre])).toBe("Em aberto"));
  it("parcial com parte faturada", () => expect(deliveryBillingStatus([pago, livre])).toBe("Parcial"));
  it("faturado com fatura pendente", () => expect(deliveryBillingStatus([pend, pago])).toBe("Faturado"));
  it("pago quando todos pagos", () => expect(deliveryBillingStatus([pago, pago])).toBe("Pago"));
});

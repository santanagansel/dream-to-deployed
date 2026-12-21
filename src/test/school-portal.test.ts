import { describe, expect, it } from "vitest";
import { filterInvoices, invoiceDeliveries, portalSummary } from "@/lib/school-portal";

const inv = [{ status: "pago", total: 100 }, { status: "pendente", total: 40.5 }, { status: "pendente", total: 9.5 }];

describe("portal da escola", () => {
  it("vincula comprovantes pelos produtos e mantém a entrega completa quando dividida entre faturas", () => {
    const a = { id: "a", items: [{ invoice_id: "nf1" }, { invoice_id: "nf2" }, { invoice_id: null }] };
    const b = { id: "b", items: [{ invoice_id: "nf2" }] };
    const c = { id: "c", items: [{ invoice_id: null }] };
    expect(invoiceDeliveries([a, b, c], "nf1")).toEqual([a]);
    expect(invoiceDeliveries([a, b, c], "nf2")).toEqual([a, b]);
    expect(invoiceDeliveries([a, b, c], "missing")).toEqual([]);
  });
  it("separa faturas em aberto e pagas", () => {
    expect(filterInvoices(inv, "aberto")).toHaveLength(2);
    expect(filterInvoices(inv, "pagas")).toEqual([inv[0]]);
    expect(filterInvoices(inv, "todas")).toHaveLength(3);
  });
  it("soma entregas, em aberto e pagas", () => {
    expect(portalSummary([{ total: 10.1 }, { total: 20.2 }], inv)).toEqual({ deliveries: 2, delivered: 30.3, open: 50, paid: 100 });
  });
});

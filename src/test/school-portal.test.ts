import { describe, expect, it } from "vitest";
import { filterInvoices, portalSummary } from "@/lib/school-portal";

const inv = [{ status: "pago", total: 100 }, { status: "pendente", total: 40.5 }, { status: "pendente", total: 9.5 }];

describe("portal da escola", () => {
  it("separa faturas em aberto e pagas", () => {
    expect(filterInvoices(inv, "aberto")).toHaveLength(2);
    expect(filterInvoices(inv, "pagas")).toEqual([inv[0]]);
    expect(filterInvoices(inv, "todas")).toHaveLength(3);
  });
  it("soma entregas, em aberto e pagas", () => {
    expect(portalSummary([{ total: 10.1 }, { total: 20.2 }], inv)).toEqual({ deliveries: 2, delivered: 30.3, open: 50, paid: 100 });
  });
});

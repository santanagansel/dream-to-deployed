import { describe, expect, it } from "vitest";
import { invoiceFileName, invoiceTotal, type InvoiceDoc } from "@/lib/invoice-pdf";

const d: InvoiceDoc = { number: 155, date: "2026-12-01", period_start: null, period_end: null, school: "E. E. João Matheus",
  school_cnpj: "", school_address: "", school_city: "", items: [{ product_name: "Coentro", quantity: 2, unit_price: 10.5 }, { product_name: "Rucula", quantity: 1.5, unit_price: 4 }] };

describe("fatura PDF", () => {
  it("soma o total dos itens", () => expect(invoiceTotal(d)).toBe(27));
  it("nomeia o arquivo com número e escola", () => expect(invoiceFileName(d)).toBe("Fatura-000155-E_E_Joa_o_Matheus.pdf".replace("Joa_o", "Joao")));
});

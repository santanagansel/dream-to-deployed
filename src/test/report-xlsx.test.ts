import { describe, expect, it } from "vitest";
import { xlsxCell } from "@/lib/report-xlsx";

describe("planilha do relatório", () => {
  it("valor em reais vira número", () => expect(xlsxCell("R$\u00a01.234,56", true)).toEqual({ value: 1234.56, format: '"R$" #,##0.00' }));
  it("valor negativo em reais", () => expect(xlsxCell("-R$\u00a010,50", true).value).toBe(-10.5));
  it("percentual vira fração", () => expect(xlsxCell("38,5%", true)).toEqual({ value: 0.385, format: "0.0%" }));
  it("quantidade com milhar e decimal", () => expect(xlsxCell("1.234,5", true).value).toBe(1234.5));
  it("texto de coluna não numérica fica como está", () => expect(xlsxCell("65999990000", false)).toEqual({ value: "65999990000" }));
  it("data em coluna numérica não é convertida", () => expect(xlsxCell("08/12/2026", true)).toEqual({ value: "08/12/2026" }));
});

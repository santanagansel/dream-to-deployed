import { describe, expect, it } from "vitest";
import { buildReportPdf, reportFileName } from "@/lib/report-pdf";
import { emptyBrand } from "@/hooks/use-brand";

describe("PDF de relatório", () => {
  it("gera PDF com várias páginas e nome do arquivo sem acentos", async () => {
    const doc = { title: "Consumo de Produtos", filters: "Período: todo", kpis: [{ label: "Total", value: "R$ 1,00" }],
      head: ["Produto", "Valor"], align: ["left", "right"] as const, rows: Array.from({ length: 120 }, (_, i) => [`P${i}`, "R$ 1,00"]), foot: ["Total", "R$ 120,00"] };
    const blob = await buildReportPdf({ ...doc, align: [...doc.align] }, emptyBrand, null);
    const text = await new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsText(blob); });
    expect(text.startsWith("%PDF")).toBe(true);
    expect((text.match(/\/Type \/Page\b/g) ?? []).length).toBeGreaterThan(1);
    expect(reportFileName({ ...doc, align: [...doc.align] })).toMatch(/^Relatorio-Consumo_de_Produtos-\d{4}-\d{2}-\d{2}\.pdf$/);
  });
});

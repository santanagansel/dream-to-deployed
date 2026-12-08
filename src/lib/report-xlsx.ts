import type { ReportDoc } from "@/lib/report-pdf";
import { reportFileName } from "@/lib/report-pdf";

export type XlsxCell = { value: string | number; format?: string };

/** Converte o texto mostrado no relatório ("R$ 1.234,56", "38,5%", "1.234,5") em número de planilha; só em colunas numéricas. */
export function xlsxCell(v: string | number, numeric: boolean): XlsxCell {
  if (typeof v === "number") return { value: v };
  if (!numeric) return { value: v };
  const s = v.replace(/\s/g, "");
  const num = (t: string) => Number(t.replace(/\./g, "").replace(",", "."));
  const plain = "\\d{1,3}(?:\\.\\d{3})*(?:,\\d+)?|\\d+(?:,\\d+)?";
  const money = new RegExp(`^(-?)R\\$(-?)(${plain})$`).exec(s);
  if (money) return { value: (money[1] || money[2] ? -1 : 1) * num(money[3] ?? "0"), format: '"R$" #,##0.00' };
  const pct = new RegExp(`^(-?)(${plain})%$`).exec(s);
  if (pct) return { value: (pct[1] ? -1 : 1) * num(pct[2] ?? "0") / 100, format: "0.0%" };
  const n = new RegExp(`^(-?)(${plain})$`).exec(s);
  if (n) return { value: (n[1] ? -1 : 1) * num(n[2] ?? "0"), format: "#,##0.###" };
  return { value: v };
}

export const xlsxFileName = (d: ReportDoc) => reportFileName(d).replace(/\.pdf$/, ".xlsx");

/** Planilha do relatório: identificação, resumo, cabeçalho, linhas e totais, com valores numéricos de verdade. */
export async function buildReportXlsx(d: ReportDoc, company: string): Promise<Blob> {
  const { default: writeXlsxFile } = await import("write-excel-file/universal-single-thread");
  const bold = { fontWeight: "bold" as const };
  const line = (r: (string | number)[], style: object = {}) =>
    r.map((c, i) => ({ ...xlsxCell(c, d.align[i] === "right"), align: d.align[i] ?? ("left" as const), ...style }));
  const data = [
    [{ value: company, ...bold, fontSize: 14 }],
    [{ value: d.title, ...bold }],
    [{ value: d.filters }],
    [{ value: `Emitido em ${new Date().toLocaleString("pt-BR")}` }],
    [],
    ...d.kpis.map((k) => [{ value: k.label, ...bold }, { ...xlsxCell(k.value, true), align: "right" as const }]),
    [],
    d.head.map((h, i) => ({ value: h, ...bold, align: d.align[i] ?? ("left" as const), backgroundColor: "#DDEBE4" })),
    ...d.rows.map((r) => line(r)),
    ...(d.foot ? [line(d.foot, bold)] : []),
  ];
  const columns = d.head.map((h, i) => ({
    width: Math.min(45, Math.max(12, h.length + 2, ...d.rows.map((r) => String(r[i] ?? "").length + 2))),
  }));
  const blob = await writeXlsxFile(data, { columns, sheet: "Relatório" }).toBlob();
  return new Blob([blob], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

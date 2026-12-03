import type { BrandData } from "@/hooks/use-brand";
import { invoicePalette } from "@/lib/invoice-pdf";

export type Align = "left" | "right" | "center";
export type ReportDoc = {
  title: string; filters: string; kpis: { label: string; value: string }[];
  head: string[]; align: Align[]; rows: (string | number)[][]; foot?: (string | number)[];
};

export const reportFileName = (d: ReportDoc) =>
  `Relatorio-${d.title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w]+/g, "_").replace(/^_|_$/g, "")}-${new Date().toISOString().slice(0, 10)}.pdf`;

/** Relatório A4 timbrado: cabeçalho da marca, resumo, tabela com cabeçalho repetido e paginação. */
export async function buildReportPdf(d: ReportDoc, brand: BrandData, logoUrl: string | null): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");
  const landscape = d.head.length > 5;
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: landscape ? "landscape" : "portrait" });
  const c = invoicePalette();
  const W = landscape ? 297 : 210, H = landscape ? 210 : 297, M = 14, right = W - M, width = W - 2 * M;
  const emitted = new Date().toLocaleString("pt-BR");
  const company = brand.company_name || "HortaNet";
  pdf.setProperties({ title: `${d.title} — ${company}`, author: company });
  pdf.setFillColor(...c.primary).rect(M, 10, width - 24, 1.5, "F");
  pdf.setFillColor(...c.highlight).rect(right - 24, 10, 24, 1.5, "F");
  let x = M;
  if (logoUrl) {
    try {
      const img = pdf.getImageProperties(logoUrl);
      const s = Math.min(30 / img.width, 18 / img.height);
      pdf.addImage(logoUrl, img.fileType, M, 16, img.width * s, img.height * s);
      x = M + img.width * s + 5;
    } catch { /* segue só com o nome */ }
  }
  pdf.setFont("helvetica", "bold").setFontSize(11).setTextColor(...c.ink).text(company, x, 21);
  pdf.setFont("helvetica", "normal").setFontSize(8).setTextColor(...c.muted);
  [brand.cnpj && `CNPJ: ${brand.cnpj}`, [brand.city, brand.phone].filter(Boolean).join(" • ")].filter(Boolean)
    .forEach((l, i) => pdf.text(String(l), x, 26 + i * 4));
  pdf.setFont("helvetica", "bold").setFontSize(15).setTextColor(...c.primary).text(d.title.toUpperCase(), right, 21, { align: "right" });
  pdf.setFont("helvetica", "normal").setFontSize(8).setTextColor(...c.muted).text(`Emitido em ${emitted}`, right, 27, { align: "right" });
  let y = 39;
  pdf.setDrawColor(...c.line).setLineWidth(0.3).line(M, y, right, y);
  y += 6;
  pdf.setFontSize(9).setTextColor(...c.ink).text(pdf.splitTextToSize(d.filters, width), M, y);
  y += 5;
  if (d.kpis.length) {
    const gap = 4, w = (width - gap * (d.kpis.length - 1)) / d.kpis.length;
    d.kpis.forEach((k, i) => {
      const bx = M + i * (w + gap);
      pdf.setFillColor(...c.soft).rect(bx, y, w, 15, "F");
      pdf.setFillColor(...(i === 0 ? c.highlight : c.primary)).rect(bx, y, 1.2, 15, "F");
      pdf.setFont("helvetica", "bold").setFontSize(7).setTextColor(...c.muted).text(k.label.toUpperCase(), bx + 4, y + 5.5);
      pdf.setFontSize(11).setTextColor(...c.primary).text(k.value, bx + 4, y + 11.5);
    });
    y += 21;
  }
  autoTable(pdf, {
    startY: y, margin: { left: M, right: M, top: 22, bottom: 18 },
    head: [d.head.map((h) => h.toUpperCase())], body: d.rows.map((r) => r.map(String)),
    ...(d.foot ? { foot: [d.foot.map(String)] } : {}),
    theme: "plain", rowPageBreak: "avoid", showHead: "everyPage", showFoot: "lastPage",
    styles: { font: "helvetica", fontSize: 8.5, cellPadding: 2.4, textColor: c.ink, lineColor: c.line, lineWidth: { bottom: 0.15 }, overflow: "linebreak" },
    headStyles: { fillColor: c.primary, textColor: c.paper, fontStyle: "bold", fontSize: 7.5 },
    footStyles: { fillColor: c.soft, textColor: c.primary, fontStyle: "bold", fontSize: 9 },
    alternateRowStyles: { fillColor: c.soft },
    didParseCell: (cell) => { cell.cell.styles.halign = d.align[cell.column.index] ?? "left"; },
  });
  const pages = pdf.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    pdf.setPage(p);
    if (p > 1) {
      pdf.setFont("helvetica", "bold").setFontSize(9).setTextColor(...c.primary).text(d.title.toUpperCase(), M, 15);
      pdf.setFont("helvetica", "normal").setFontSize(8).setTextColor(...c.muted).text(company, right, 15, { align: "right" });
    }
    pdf.setDrawColor(...c.line).line(M, H - 13, right, H - 13);
    pdf.setFont("helvetica", "normal").setFontSize(7).setTextColor(...c.muted);
    pdf.text(`Documento gerado pelo HortaNet • ${emitted}`, M, H - 8);
    pdf.text(`Página ${p} de ${pages}`, right, H - 8, { align: "right" });
  }
  return pdf.output("blob");
}

import type { BrandData } from "@/hooks/use-brand";

export type InvoiceDoc = {
  number: number; date: string; period_start: string | null; period_end: string | null;
  school: string; school_cnpj: string; school_address: string; school_city: string;
  fiscal_note_number?: string | null;
  items: { product_name: string; quantity: number; unit_price: number; unit?: string }[];
};

export const brDate = (d: string | null) => (d ? d.split("-").reverse().join("/") : "");
export const money = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const qty = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
export const invoiceTotal = (d: InvoiceDoc) => d.items.reduce((a, i) => a + i.quantity * i.unit_price, 0);
export const invoiceFileName = (d: InvoiceDoc) =>
  `Fatura-${String(d.number).padStart(6, "0")}-${d.school.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w]+/g, "_").replace(/^_|_$/g, "")}.pdf`;

/** Shared print colors are read only when generating a PDF in the browser. */
export function invoicePalette() {
  const css = getComputedStyle(document.documentElement);
  const color = (name: string): [number, number, number] => {
    const values = css.getPropertyValue(`--invoice-${name}-rgb`).split(",").map(Number);
    return [values[0] ?? 0, values[1] ?? 0, values[2] ?? 0];
  };
  return { primary: color("primary"), highlight: color("highlight"), paper: color("paper"),
    ink: color("ink"), muted: color("muted"), line: color("line"), soft: color("soft") };
}

/** A4, data-built document: repeat headers, keep rows intact and sign only on the final page. */
export async function buildInvoicePdf(d: InvoiceDoc, brand: BrandData, logoUrl: string | null): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const c = invoicePalette();
  const W = 210, M = 16, right = W - M, width = W - 2 * M;
  const number = String(d.number).padStart(6, "0");
  const emitted = new Date().toLocaleString("pt-BR");
  pdf.setProperties({ title: `Fatura ${number} — ${d.school}`, subject: "Fatura de fornecimento de produtos", author: brand.company_name || "HortaNet" });
  pdf.setFillColor(...c.primary).rect(M, 13, width - 24, 1.5, "F");
  pdf.setFillColor(...c.highlight).rect(right - 24, 13, 24, 1.5, "F");
  if (logoUrl) {
    try {
      const image = pdf.getImageProperties(logoUrl);
      const scale = Math.min(48 / image.width, 22 / image.height);
      pdf.addImage(logoUrl, image.fileType, M, 22, image.width * scale, image.height * scale);
    } catch { /* The supplier name below remains visible if its logo is unsupported. */ }
  } else {
    pdf.setFont("helvetica", "bold").setFontSize(13).setTextColor(...c.primary);
    pdf.text(pdf.splitTextToSize(brand.company_name || "HortaNet", 82), M, 29);
  }
  pdf.setFont("helvetica", "bold").setFontSize(25).setTextColor(...c.primary).text("FATURA", right, 29, { align: "right" });
  pdf.setFontSize(11).setTextColor(...c.ink).text(`Nº ${number}`, right, 37, { align: "right" });
  pdf.setFont("helvetica", "normal").setFontSize(9).setTextColor(...c.muted).text(`Emissão: ${brDate(d.date)}`, right, 43, { align: "right" });
  let y = 53;
  if (d.fiscal_note_number) {
    const lines: string[] = pdf.splitTextToSize(`Nota Fiscal: ${d.fiscal_note_number}`, width);
    pdf.setFontSize(10).setTextColor(...c.ink).text(lines, M, y);
    y += lines.length * 5 + 4;
  }
  if (d.period_start) {
    pdf.setFontSize(9).text(`Período de fornecimento: ${brDate(d.period_start)} a ${brDate(d.period_end)}`, M, y);
    y += 9;
  }
  const columnWidth = (width - 10) / 2;
  const party = (x: number, title: string, name: string, details: string[]) => {
    pdf.setFont("helvetica", "bold").setFontSize(8).setTextColor(...c.primary).text(title, x, y);
    pdf.setFontSize(11).setTextColor(...c.ink);
    const nameLines: string[] = pdf.splitTextToSize(name, columnWidth);
    pdf.text(nameLines, x, y + 7);
    let bottom = y + 7 + (nameLines.length - 1) * 4.5;
    pdf.setFont("helvetica", "normal").setFontSize(9).setTextColor(...c.muted);
    details.filter(Boolean).forEach((line) => {
      const lines: string[] = pdf.splitTextToSize(line, columnWidth);
      bottom += 5;
      pdf.text(lines, x, bottom);
      bottom += (lines.length - 1) * 4;
    });
    return bottom;
  };
  const supplierEnd = party(M, "EMITENTE", brand.company_name || "HortaNet", [brand.cnpj && `CNPJ: ${brand.cnpj}`, brand.address, brand.city, brand.company_email, brand.phone]);
  const schoolEnd = party(M + columnWidth + 10, "DESTINATÁRIO", d.school, [d.school_cnpj && `CNPJ: ${d.school_cnpj}`, d.school_address, d.school_city]);
  y = Math.max(supplierEnd, schoolEnd) + 10;
  pdf.setDrawColor(...c.line).setLineWidth(0.3).line(M, y, right, y);
  y += 8;
  let tableEnd = y;
  autoTable(pdf, {
    startY: y, margin: { left: M, right: M, top: 28, bottom: 22 },
    head: [["ITEM", "PRODUTO", "UN.", "QTD.", "VALOR UNIT.", "TOTAL"]],
    body: d.items.map((i, k) => [String(k + 1).padStart(2, "0"), i.product_name, i.unit ?? "—", qty(i.quantity), money(i.unit_price), money(i.quantity * i.unit_price)]),
    theme: "plain", rowPageBreak: "avoid", showHead: "everyPage",
    styles: { font: "helvetica", fontSize: 9, cellPadding: 3, textColor: c.ink, lineColor: c.line, lineWidth: { bottom: 0.15 }, overflow: "linebreak" },
    headStyles: { fillColor: c.primary, textColor: c.paper, fontStyle: "bold", fontSize: 8 },
    columnStyles: { 0: { cellWidth: 13, textColor: c.muted }, 1: { cellWidth: 53 }, 2: { cellWidth: 18 }, 3: { cellWidth: 26, halign: "right" }, 4: { cellWidth: 32, halign: "right" }, 5: { cellWidth: 36, halign: "right", fontStyle: "bold" } },
    alternateRowStyles: { fillColor: c.soft },
    didParseCell: (data) => { if (data.section === "head" && data.column.index >= 3) data.cell.styles.halign = "right"; },
    didDrawPage: (data) => { tableEnd = data.cursor?.y ?? tableEnd; },
  });
  let ty = tableEnd + 9;
  if (ty + 65 > 272) { pdf.addPage(); ty = 32; }
  pdf.setFillColor(...c.soft).rect(right - 95, ty, 95, 20, "F");
  pdf.setFillColor(...c.highlight).rect(right - 95, ty, 1.2, 20, "F");
  pdf.setFont("helvetica", "bold").setFontSize(9).setTextColor(...c.muted).text("TOTAL GERAL", right - 90, ty + 11.5);
  pdf.setFontSize(17).setTextColor(...c.primary).text(money(invoiceTotal(d)), right - 5, ty + 12.5, { align: "right" });
  const signatureY = ty + 32;
  pdf.setFont("helvetica", "normal").setFontSize(9).setTextColor(...c.muted);
  pdf.text("Atesto que os produtos descritos nesta fatura foram entregues e conferidos.", M, signatureY);
  pdf.setDrawColor(...c.line).line(M, signatureY + 20, M + 112, signatureY + 20);
  pdf.line(right - 45, signatureY + 20, right, signatureY + 20);
  pdf.setFontSize(8).text("Assinatura e carimbo do responsável", M, signatureY + 25);
  pdf.text("Data: ____ / ____ / ______", right - 45, signatureY + 25);
  const pages = pdf.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    pdf.setPage(page);
    if (page > 1) {
      pdf.setFont("helvetica", "bold").setFontSize(9).setTextColor(...c.primary).text(`FATURA Nº ${number}`, M, 18);
      pdf.setFont("helvetica", "normal").setFontSize(8).setTextColor(...c.muted).text(pdf.splitTextToSize(d.school, 105)[0] ?? "", right, 18, { align: "right" });
      pdf.setDrawColor(...c.line).line(M, 22, right, 22);
    }
    pdf.setDrawColor(...c.line).line(M, 281, right, 281);
    pdf.setFont("helvetica", "normal").setFontSize(7).setTextColor(...c.muted);
    pdf.text(`Documento gerado pelo HortaNet • ${emitted}`, M, 286);
    pdf.text(`Página ${page} de ${pages}`, right, 286, { align: "right" });
  }
  return pdf.output("blob");
}

export async function deliverFile(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: blob.type });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: filename }); return; }
    catch (e) { if ((e as DOMException).name === "AbortError") return; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

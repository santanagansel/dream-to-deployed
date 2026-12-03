import type { BrandData } from "@/hooks/use-brand";

export type InvoiceDoc = {
  number: number; date: string; period_start: string | null; period_end: string | null;
  school: string; school_cnpj: string; school_address: string; school_city: string;
  items: { product_name: string; quantity: number; unit_price: number; unit?: string }[];
};

export const brDate = (d: string | null) => (d ? d.split("-").reverse().join("/") : "");
export const money = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const qty = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
export const invoiceTotal = (d: InvoiceDoc) => d.items.reduce((a, i) => a + i.quantity * i.unit_price, 0);
export const invoiceFileName = (d: InvoiceDoc) =>
  `Fatura-${String(d.number).padStart(6, "0")}-${d.school.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w]+/g, "_").replace(/^_|_$/g, "")}.pdf`;

/** Builds an A4 invoice PDF from data (no screenshots), so tables break cleanly across pages. */
export async function buildInvoicePdf(d: InvoiceDoc, brand: BrandData, logoUrl: string | null): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210, M = 14;
  const green: [number, number, number] = [27, 107, 74];
  if (logoUrl) {
    try {
      const fmt = logoUrl.startsWith("data:image/jpeg") ? "JPEG" : "PNG";
      const p = pdf.getImageProperties(logoUrl);
      const h = 22, w = Math.min(45, (p.width / p.height) * h);
      pdf.addImage(logoUrl, fmt, M, 12, w, h);
    } catch { /* logo em formato não suportado: segue sem logo */ }
  }
  pdf.setFont("helvetica", "bold").setFontSize(26).setTextColor(160, 165, 175).text("FATURA", W - M, 22, { align: "right" });
  pdf.setFontSize(11).setTextColor(40, 40, 40).text(`Nº #${String(d.number).padStart(6, "0")} | ${brDate(d.date)}`, W - M, 30, { align: "right" });
  if (d.period_start) pdf.setFont("helvetica", "normal").setFontSize(9).text(`Período: ${brDate(d.period_start)} a ${brDate(d.period_end)}`, W - M, 35, { align: "right" });

  const box = (y: number, title: string, name: string, lines: string[]) => {
    const h = 14 + lines.length * 5;
    pdf.setDrawColor(220, 224, 230).setFillColor(250, 251, 252).roundedRect(M, y, W - 2 * M, h, 2, 2, "FD");
    pdf.setFont("helvetica", "bold").setFontSize(8.5).setTextColor(...green).text(title, M + 5, y + 6);
    pdf.setFontSize(11.5).setTextColor(20, 20, 20).text(name, M + 5, y + 12);
    pdf.setFont("helvetica", "normal").setFontSize(9).setTextColor(90, 90, 90);
    lines.forEach((l, i) => pdf.text(l, M + 5, y + 17 + i * 5));
    return y + h + 5;
  };
  let y = 42;
  y = box(y, "EMITENTE", brand.company_name || "HortaNet", [
    brand.cnpj && `CNPJ: ${brand.cnpj}`,
    [brand.address, brand.city].filter(Boolean).join(" - "),
    [brand.company_email, brand.phone].filter(Boolean).join(" | "),
  ].filter(Boolean) as string[]);
  y = box(y, "DESTINATÁRIO", d.school, [
    d.school_cnpj && `CNPJ: ${d.school_cnpj}`,
    [d.school_address, d.school_city].filter(Boolean).join(" - "),
  ].filter(Boolean) as string[]);

  autoTable(pdf, {
    startY: y, margin: { left: M, right: M },
    head: [["PRODUTO", ...["QTD", "UNIT.", "TOTAL"].map((content) => ({ content, styles: { halign: "right" as const } }))]],
    body: d.items.map((i) => [i.product_name, `${qty(i.quantity)} ${i.unit ?? ""}`, money(i.unit_price), money(i.quantity * i.unit_price)]),
    styles: { fontSize: 9.5, cellPadding: 2.5, textColor: [30, 30, 30] },
    headStyles: { fillColor: [241, 243, 246], textColor: [110, 115, 125], fontStyle: "bold" },
    columnStyles: { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "right", fontStyle: "bold" } },
    alternateRowStyles: { fillColor: [252, 252, 253] },
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let ty = ((pdf as any).lastAutoTable?.finalY ?? y) + 8;
  if (ty > 262) { pdf.addPage(); ty = 20; }
  pdf.setDrawColor(220, 224, 230).setFillColor(250, 251, 252).roundedRect(W - M - 85, ty, 85, 16, 2, 2, "FD");
  pdf.setFont("helvetica", "bold").setFontSize(9).setTextColor(90, 90, 90).text("TOTAL GERAL", W - M - 80, ty + 10);
  pdf.setFontSize(15).setTextColor(...green).text(money(invoiceTotal(d)), W - M - 5, ty + 10.5, { align: "right" });
  pdf.setFont("helvetica", "normal").setFontSize(8).setTextColor(150, 150, 150).text("HortaNet - Gestão e Tecnologia no Campo", W / 2, 290, { align: "center" });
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

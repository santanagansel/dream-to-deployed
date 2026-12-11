import { MANUAL } from "@/data/manual";

/** A fonte padrão do PDF não tem seta nem sinal de menos tipográfico. */
const limpo = (t: string) => t.replace(/→/g, ">").replace(/−/g, "-");

async function toDataUrl(src: string): Promise<string | null> {
  try {
    const res = await fetch(src);
    if (!res.ok || !(res.headers.get("content-type") ?? "").startsWith("image/")) return null;
    const b = await res.blob();
    return await new Promise((r) => { const f = new FileReader(); f.onload = () => r(String(f.result)); f.readAsDataURL(b); });
  } catch { return null; }
}

/** Manual em PDF A4: mesmo conteúdo da Ajuda (MANUAL), com a foto da tela ao lado de cada passo a passo. */
export async function buildManualPdf(): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const W = 210, H = 297, M = 16, IW = 50, IH = 92, GAP = 7;
  type RGB = [number, number, number];
  const verde: RGB = [27, 107, 74], terra: RGB = [194, 87, 27], texto: RGB = [45, 45, 45];
  const telas = new Map<string, string | null>();
  await Promise.all(MANUAL.flatMap((s) => s.topicos).filter((t) => t.tela).map(async (t) => { telas.set(t.tela!, await toDataUrl(`/manual/${t.tela}.jpg`)); }));
  const logo = await toDataUrl("/icons/icon-512.png");
  const hoje = new Date().toLocaleDateString("pt-BR");

  // Capa
  pdf.setFillColor(...verde); pdf.rect(0, 0, W, H, "F");
  if (logo) { pdf.setFillColor(255, 255, 255); pdf.roundedRect(W / 2 - 30, 52, 60, 60, 6, 6, "F"); pdf.addImage(logo, "PNG", W / 2 - 25, 57, 50, 50); }
  pdf.setTextColor(255, 255, 255); pdf.setFont("helvetica", "bold"); pdf.setFontSize(36);
  pdf.text("HortaNet", W / 2, 135, { align: "center" });
  pdf.setFontSize(20); pdf.text("Manual do Usuário", W / 2, 150, { align: "center" });
  pdf.setFillColor(...terra); pdf.rect(W / 2 - 30, 158, 60, 1.5, "F");
  pdf.setFont("helvetica", "normal"); pdf.setFontSize(13);
  pdf.text("Do plantio à entrega, tudo sob controle.", W / 2, 172, { align: "center" });
  pdf.setFontSize(11);
  pdf.text("Todas as telas do sistema, com o passo a passo de cada uma.", W / 2, 182, { align: "center" });
  pdf.text(`Emitido em ${hoje}`, W / 2, H - 28, { align: "center" });
  pdf.text("www.hortanet.com.br  •  suporte@hortanet.com.br  •  WhatsApp (65) 99330-1170", W / 2, H - 20, { align: "center" });

  // Conteúdo
  let y = 0;
  const header = () => {
    pdf.setFillColor(...verde); pdf.rect(0, 0, W, 16, "F");
    pdf.setTextColor(255, 255, 255); pdf.setFont("helvetica", "bold"); pdf.setFontSize(11);
    pdf.text("HortaNet — Manual do Usuário", M, 10.5);
    y = 28;
  };
  const page = () => { pdf.addPage(); header(); };
  const ensure = (h: number) => { if (y + h > H - 18) page(); };
  const indice: { titulo: string; pagina: number; secao: boolean }[] = [];
  const LH = 5;

  for (const s of MANUAL) {
    page();
    indice.push({ titulo: s.secao, pagina: pdf.getNumberOfPages(), secao: true });
    pdf.setTextColor(...terra); pdf.setFont("helvetica", "bold"); pdf.setFontSize(17); pdf.text(s.secao, M, y);
    pdf.setFillColor(...terra); pdf.rect(M, y + 2.5, 24, 0.8, "F"); y += 12;
    for (const t of s.topicos) {
      const img = t.tela ? telas.get(t.tela) ?? null : null;
      const tw = W - 2 * M - (img ? IW + GAP : 0) - 7;
      pdf.setFont("helvetica", "normal"); pdf.setFontSize(10.5);
      const passos = t.passos.map((p) => pdf.splitTextToSize(limpo(p), tw) as string[]);
      const dica = t.dica ? (pdf.splitTextToSize(limpo(`Dica: ${t.dica}`), tw + 1) as string[]) : [];
      const textH = 8 + passos.reduce((a, l) => a + l.length * LH + 2, 0) + (dica.length ? dica.length * LH + 8 : 0);
      ensure(Math.max(textH, img ? IH + 4 : 0) + 6);
      indice.push({ titulo: t.titulo, pagina: pdf.getNumberOfPages(), secao: false });
      const top = y;
      pdf.setTextColor(...verde); pdf.setFont("helvetica", "bold"); pdf.setFontSize(12.5); pdf.text(t.titulo, M, y); y += 7;
      passos.forEach((lines, i) => {
        pdf.setFillColor(...verde); pdf.circle(M + 2.2, y - 1.4, 2.3, "F");
        pdf.setTextColor(255, 255, 255); pdf.setFont("helvetica", "bold"); pdf.setFontSize(8); pdf.text(String(i + 1), M + 2.2, y - 0.4, { align: "center" });
        pdf.setTextColor(...texto); pdf.setFont("helvetica", "normal"); pdf.setFontSize(10.5); pdf.text(lines, M + 7, y);
        y += lines.length * LH + 2;
      });
      if (dica.length) {
        y += 1; const h = dica.length * LH + 4;
        pdf.setFillColor(250, 240, 230); pdf.roundedRect(M + 5, y - 4, tw + 4, h, 1.5, 1.5, "F");
        pdf.setFillColor(...terra); pdf.rect(M + 5, y - 4, 1, h, "F");
        pdf.setTextColor(120, 60, 20); pdf.setFontSize(10); pdf.text(dica, M + 8.5, y + 0.5); y += h + 1;
      }
      if (img) {
        const x = W - M - IW, ih = t.tela === "whatsapp" ? IH + 9 : IH;
        pdf.addImage(img, "JPEG", x, top - 4, IW, ih, t.tela, "FAST");
        pdf.setDrawColor(190, 190, 190); pdf.setLineWidth(0.3); pdf.roundedRect(x, top - 4, IW, ih, 1.5, 1.5, "S");
        y = Math.max(y, top - 4 + ih + 2);
      }
      y += 6;
    }
  }

  // Suporte
  ensure(40);
  pdf.setFillColor(245, 240, 232); pdf.roundedRect(M, y, W - 2 * M, 34, 3, 3, "F");
  pdf.setTextColor(...verde); pdf.setFont("helvetica", "bold"); pdf.setFontSize(13); pdf.text("Precisa de ajuda? Fale com o suporte", M + 6, y + 10);
  pdf.setTextColor(...texto); pdf.setFont("helvetica", "normal"); pdf.setFontSize(11);
  pdf.text("WhatsApp: (65) 99330-1170", M + 6, y + 18); pdf.text("E-mail: suporte@hortanet.com.br", M + 6, y + 24);
  pdf.text("Site: www.hortanet.com.br  •  Sistema: app.hortanet.com.br", M + 6, y + 30);

  // Sumário (inserido depois da capa; as páginas de conteúdo avançam uma posição por página de sumário)
  const porPagina = Math.floor((H - 18 - 42) / 6);
  const paginasSumario = Math.ceil(indice.length / porPagina);
  for (let k = 0; k < paginasSumario; k++) {
    pdf.insertPage(2 + k); header();
    pdf.setTextColor(...terra); pdf.setFont("helvetica", "bold"); pdf.setFontSize(17); pdf.text(k ? "Sumário (continuação)" : "Sumário", M, y); y += 12;
    for (const e of indice.slice(k * porPagina, (k + 1) * porPagina)) {
      const n = String(e.pagina + paginasSumario - 1);
      pdf.setFont("helvetica", e.secao ? "bold" : "normal"); pdf.setFontSize(e.secao ? 11.5 : 10.5);
      pdf.setTextColor(...(e.secao ? verde : texto));
      const x = e.secao ? M : M + 6;
      pdf.text(e.titulo, x, y); pdf.text(n, W - M, y, { align: "right" });
      pdf.setDrawColor(200, 200, 200); pdf.setLineWidth(0.1); pdf.setLineDashPattern([0.5, 1], 0);
      pdf.line(x + pdf.getTextWidth(e.titulo) + 2, y, W - M - pdf.getTextWidth(n) - 2, y); pdf.setLineDashPattern([], 0);
      y += 6;
    }
  }

  const total = pdf.getNumberOfPages();
  for (let i = 2; i <= total; i++) {
    pdf.setPage(i); pdf.setFont("helvetica", "normal"); pdf.setTextColor(140, 140, 140); pdf.setFontSize(9);
    pdf.text("suporte@hortanet.com.br", M, H - 9); pdf.text(`Página ${i - 1} de ${total - 1}`, W - M, H - 9, { align: "right" });
  }
  return pdf.output("blob");
}

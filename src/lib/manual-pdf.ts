import { MANUAL, MANUAL_VERSION } from "@/data/manual";
const limpo = (t: string) => t.replace(/→/g, ">").replace(/−/g, "-").replace(/[“”]/g, '"');
async function toDataUrl(src: string): Promise<string> {
  const res = await fetch(src);
  if (!res.ok || !(res.headers.get("content-type") ?? "").startsWith("image/")) throw new Error("Não foi possível carregar uma imagem do manual.");
  const blob = await res.blob();
  return new Promise((resolve, reject) => { const f = new FileReader(); f.onload = () => resolve(String(f.result)); f.onerror = () => reject(new Error("Não foi possível ler a imagem.")); f.readAsDataURL(blob); });
}
/** One illustrated topic per A4 page, with proportional images and a clickable contents list. */
export async function buildManualPdf(): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const W = 210, H = 297, M = 16;
  const green: [number, number, number] = [27, 107, 74];
  const orange: [number, number, number] = [194, 87, 27];
  const ink: [number, number, number] = [45, 45, 45];
  const images = new Map<string, string>();
  // Sequential reads avoid loading the entire illustrated manual at once on a phone.
  for (const name of new Set(MANUAL.flatMap((s) => s.topicos.map((t) => t.tela)))) images.set(name, await toDataUrl(`/manual/${name}.jpg`));
  const logo = await toDataUrl("/icons/icon-512.png");
  pdf.setProperties({ title: "HortaNet — Manual do Usuário", subject: `Manual ilustrado — ${MANUAL_VERSION}`, author: "HortaNet" });
  pdf.setFillColor(...green); pdf.rect(0, 0, W, H, "F");
  pdf.setFillColor(255, 255, 255); pdf.roundedRect(75, 42, 60, 60, 5, 5, "F"); pdf.addImage(logo, "PNG", 80, 47, 50, 50);
  pdf.setTextColor(255, 255, 255); pdf.setFont("helvetica", "bold"); pdf.setFontSize(34); pdf.text("HortaNet", W / 2, 127, { align: "center" });
  pdf.setFontSize(22); pdf.text("Manual do Usuário", W / 2, 145, { align: "center" });
  pdf.setFillColor(...orange); pdf.rect(80, 155, 50, 1.5, "F");
  pdf.setFont("helvetica", "normal"); pdf.setFontSize(12);
  pdf.text("Agricultura Familiar e entregas no PNAE", W / 2, 169, { align: "center" });
  pdf.text(`Edição atualizada: ${MANUAL_VERSION}`, W / 2, 183, { align: "center" });
  pdf.setFontSize(11); pdf.text(["Passo a passo para o produtor, sua equipe e as escolas.", "Imagens demonstrativas com dados fictícios.", "Não inclui a área Administração."], W / 2, 201, { align: "center", lineHeightFactor: 1.7 });
  pdf.setFontSize(10); pdf.text(["www.hortanet.com.br", "suporte@hortanet.com.br", "WhatsApp (65) 99330-1170"], W / 2, 259, { align: "center", lineHeightFactor: 1.5 });
  const topics = MANUAL.flatMap((s) => s.topicos.map((t) => ({ section: s.secao, topic: t })));
  const contents = MANUAL.flatMap((s) => [{ title: s.secao, section: true, topic: s.topicos[0]?.titulo ?? "" }, ...s.topicos.map((t) => ({ title: t.titulo, section: false, topic: t.titulo }))]);
  const perPage = 31, indexPages = Math.ceil(contents.length / perPage);
  const pages = new Map(topics.map((t, i) => [t.topic.titulo, 2 + indexPages + i]));
  const header = (section: string) => {
    pdf.setFillColor(...green); pdf.rect(0, 0, W, 18, "F");
    pdf.setTextColor(255, 255, 255); pdf.setFont("helvetica", "bold"); pdf.setFontSize(10); pdf.text("HortaNet | Manual do Usuário", M, 11);
    pdf.setTextColor(...orange); pdf.setFontSize(10); pdf.text(section, M, 29);
  };
  for (let k = 0; k < indexPages; k++) {
    pdf.addPage(); header(k ? "Sumário (continuação)" : "Sumário");
    let y = 42;
    for (const row of contents.slice(k * perPage, (k + 1) * perPage)) {
      pdf.setTextColor(...(row.section ? green : ink)); pdf.setFont("helvetica", row.section ? "bold" : "normal"); pdf.setFontSize(row.section ? 11 : 10);
      const x = row.section ? M : M + 5; const n = pages.get(row.topic) ?? 1;
      pdf.text(row.title, x, y); pdf.text(String(n), W - M, y, { align: "right" });
      pdf.link(x, y - 4, W - M - x, 6, { pageNumber: n }); y += 7.2;
    }
  }
  for (const { section, topic } of topics) {
    pdf.addPage(); header(section);
    pdf.setTextColor(...green); pdf.setFont("helvetica", "bold"); pdf.setFontSize(18);
    const titleLines = pdf.splitTextToSize(topic.titulo, W - 2 * M) as string[];
    pdf.text(titleLines, M, 42);
    const top = 49 + (titleLines.length - 1) * 7;
    const image = images.get(topic.tela);
    if (!image) throw new Error("Imagem obrigatória do manual ausente.");
    const props = pdf.getImageProperties(image);
    const landscape = props.width > props.height;
    const textW = landscape ? W - 2 * M : 92;
    const imageX = landscape ? M : 119;
    const imageW = landscape ? W - 2 * M : 75;
    const imageMaxH = landscape ? 95 : 173;
    let y = top + 5;
    topic.passos.forEach((step, i) => {
      pdf.setFillColor(...green); pdf.circle(M + 2.5, y - 1.5, 2.5, "F");
      pdf.setTextColor(255, 255, 255); pdf.setFont("helvetica", "bold"); pdf.setFontSize(8); pdf.text(String(i + 1), M + 2.5, y - 0.5, { align: "center" });
      pdf.setTextColor(...ink); pdf.setFont("helvetica", "normal"); pdf.setFontSize(11);
      const lines = pdf.splitTextToSize(limpo(step), textW - 8) as string[];
      pdf.text(lines, M + 8, y, { lineHeightFactor: 1.35 }); y += lines.length * 5.25 + 5;
    });
    const scale = Math.min(imageW / props.width, imageMaxH / props.height);
    const iw = props.width * scale, ih = props.height * scale;
    const imageTop = landscape ? y + 5 : top;
    pdf.addImage(image, "JPEG", imageX + (imageW - iw) / 2, imageTop, iw, ih, topic.tela, "FAST");
    pdf.setTextColor(110, 110, 110); pdf.setFontSize(8);
    pdf.text(topic.tela === "impressora-80mm" ? "Montagem ilustrativa — bobina 80 mm" : "Tela do aplicativo com dados fictícios", imageX + imageW / 2, imageTop + ih + 5, { align: "center" });
    if (topic.dica) {
      const noteY = Math.max(y + 3, imageTop + ih + 13);
      pdf.setFontSize(10); const lines = pdf.splitTextToSize(limpo(`Atenção: ${topic.dica}`), W - 2 * M - 12) as string[];
      const h = lines.length * 4.8 + 10;
      if (noteY + h > H - 20) throw new Error(`O tópico ${topic.titulo} precisa de ajuste de diagramação.`);
      pdf.setFillColor(250, 240, 230); pdf.roundedRect(M, noteY, W - 2 * M, h, 2, 2, "F");
      pdf.setTextColor(120, 60, 20); pdf.text(lines, M + 6, noteY + 7, { lineHeightFactor: 1.35 });
    }
  }
  const total = pdf.getNumberOfPages();
  for (let i = 2; i <= total; i++) {
    pdf.setPage(i); pdf.setTextColor(120, 120, 120); pdf.setFont("helvetica", "normal"); pdf.setFontSize(9);
    pdf.text("www.hortanet.com.br | suporte@hortanet.com.br", M, H - 9); pdf.text(`${i} / ${total}`, W - M, H - 9, { align: "right" });
  }
  return pdf.output("blob");
}

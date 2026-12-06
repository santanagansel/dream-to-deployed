const MODULOS: [string, string][] = [
  ["Cadastros", "Grupos, produtos (com unidade, custo e preço) e escolas com contrato próprio de preços e quantidades."],
  ["Nova Entrega", "Funciona como carrinho: escolha a escola, lance os produtos do contrato e imprima o comprovante numerado."],
  ["Comprovante térmico e WhatsApp", "Impressão em 80 mm com sua marca e envio de cópia da entrega direto no WhatsApp da escola."],
  ["Histórico", "Busca, reimpressão, edição segura e exclusão de entregas, com proteção para o que já foi faturado."],
  ["Faturas", "Faturamento por produto, PDF A4 profissional com assinatura, controle de pendentes e recebidos."],
  ["Caixa mensal", "Entradas, saídas, despesas por categoria, saldo anterior automático e fechamento em PDF ou impressão."],
  ["Estoque", "Saldo por produto, entradas manuais e baixa automática a cada entrega."],
  ["Relatórios", "Vendas, lucro, contratos e entregas por escola em documentos A4 com sua marca."],
  ["Portal da Escola", "A escola entra com login próprio e acompanha comprovantes, faturas e saldo do contrato."],
  ["Minha Equipe", "Funcionários com acesso aos mesmos dados da empresa, sem compartilhar senha."],
];
const VANTAGENS = [
  "Funciona no celular e no computador, e pode ser instalado como aplicativo.",
  "Dados de cada cliente separados e protegidos.",
  "Menos papel e menos erro: contratos, saldos e faturas calculados pelo sistema.",
  "Manual completo e vídeos de treinamento dentro do sistema.",
  "Suporte direto pelo WhatsApp.",
];

async function toDataUrl(src: string): Promise<string | null> {
  try {
    const b = await (await fetch(src)).blob();
    return await new Promise((r) => { const f = new FileReader(); f.onload = () => r(String(f.result)); f.readAsDataURL(b); });
  } catch { return null; }
}

export async function buildApresentacaoPdf(): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210, H = 297, M = 18;
  const verde: [number, number, number] = [27, 107, 74], terra: [number, number, number] = [194, 87, 27];
  const logo = await toDataUrl("/icons/icon-512.png");

  // Capa
  pdf.setFillColor(...verde); pdf.rect(0, 0, W, H, "F");
  if (logo) pdf.addImage(logo, "PNG", W / 2 - 25, 60, 50, 50);
  pdf.setTextColor(255, 255, 255); pdf.setFont("helvetica", "bold"); pdf.setFontSize(36);
  pdf.text("HortaNet", W / 2, 135, { align: "center" });
  pdf.setFont("helvetica", "normal"); pdf.setFontSize(15);
  pdf.text("Do plantio à entrega, tudo sob controle.", W / 2, 147, { align: "center" });
  pdf.setFillColor(...terra); pdf.rect(W / 2 - 30, 156, 60, 1.5, "F");
  pdf.setFontSize(12);
  pdf.text(pdf.splitTextToSize("Sistema completo de gestão de entregas de hortifruti para escolas: contratos, comprovantes, faturas, caixa, estoque e portal da escola.", 140), W / 2, 172, { align: "center" });
  pdf.setFontSize(11); pdf.text("www.hortanet.com.br  •  WhatsApp (65) 99330-1170", W / 2, H - 20, { align: "center" });

  // Conteúdo
  pdf.addPage();
  let y = 0;
  const header = () => {
    pdf.setFillColor(...verde); pdf.rect(0, 0, W, 22, "F");
    pdf.setTextColor(255, 255, 255); pdf.setFont("helvetica", "bold"); pdf.setFontSize(14);
    pdf.text("HortaNet — Apresentação do Sistema", M, 14);
    y = 36;
  };
  const ensure = (h: number) => { if (y + h > H - 20) { pdf.addPage(); header(); } };
  const title = (t: string) => {
    ensure(16); pdf.setTextColor(...terra); pdf.setFont("helvetica", "bold"); pdf.setFontSize(15); pdf.text(t, M, y); y += 8;
  };
  header();
  title("Módulos do sistema");
  for (const [n, d] of MODULOS) {
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(10.5);
    const lines = pdf.splitTextToSize(d, W - 2 * M - 6);
    ensure(8 + lines.length * 5);
    pdf.setFillColor(...verde); pdf.circle(M + 1.5, y - 1.3, 1.3, "F");
    pdf.setTextColor(...verde); pdf.setFont("helvetica", "bold"); pdf.setFontSize(12); pdf.text(n, M + 6, y); y += 5.5;
    pdf.setTextColor(50, 50, 50); pdf.setFont("helvetica", "normal"); pdf.setFontSize(10.5); pdf.text(lines, M + 6, y); y += lines.length * 5 + 3;
  }
  y += 4; title("Por que usar o HortaNet");
  for (const v of VANTAGENS) {
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(10.5);
    const lines = pdf.splitTextToSize(v, W - 2 * M - 6); ensure(lines.length * 5 + 3);
    pdf.setTextColor(50, 50, 50); pdf.setFont("helvetica", "normal"); pdf.setFontSize(10.5);
    pdf.text("•", M + 1, y); pdf.text(lines, M + 6, y); y += lines.length * 5 + 2;
  }
  y += 3; ensure(31);
  pdf.setFillColor(245, 240, 232); pdf.roundedRect(M, y, W - 2 * M, 30, 3, 3, "F");
  pdf.setTextColor(...verde); pdf.setFont("helvetica", "bold"); pdf.setFontSize(13); pdf.text("Fale com a gente", M + 6, y + 10);
  pdf.setTextColor(50, 50, 50); pdf.setFont("helvetica", "normal"); pdf.setFontSize(11);
  pdf.text("WhatsApp: (65) 99330-1170", M + 6, y + 18); pdf.text("Site: www.hortanet.com.br  •  Sistema: app.hortanet.com.br", M + 6, y + 25);

  const n = pdf.getNumberOfPages();
  for (let i = 2; i <= n; i++) { pdf.setPage(i); pdf.setTextColor(140, 140, 140); pdf.setFontSize(9); pdf.text(`Página ${i - 1} de ${n - 1}`, W - M, H - 10, { align: "right" }); }
  return pdf.output("blob");
}

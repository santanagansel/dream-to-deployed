/** Comprovante como imagem para o WhatsApp: mesmo cupom da impressão, enviado como foto. */
export const receiptFileName = (order: number | null) =>
  `comprovante-${order != null ? String(order).padStart(5, "0") : "entrega"}.png`;

/** Conversa da escola sem o texto do link antigo, para anexar a imagem baixada. */
export const chatOnly = (waUrl: string) => waUrl.split("?")[0] ?? waUrl;

type ShareNav = { share?: (d: ShareData) => Promise<void>; canShare?: (d: ShareData) => boolean };

/** Compartilha o arquivo quando o aparelho aceita; senão entrega pelo download. */
export async function sendReceiptImage(blob: Blob, name: string, nav: ShareNav, download: (b: Blob, n: string) => void): Promise<"shared" | "cancelled" | "downloaded"> {
  const file = new File([blob], name, { type: "image/png" });
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try { await nav.share({ files: [file] }); return "shared"; }
    catch (e) { if ((e as { name?: string }).name === "AbortError") return "cancelled"; }
  }
  download(blob, name);
  return "downloaded";
}

export async function couponPng(el: HTMLElement): Promise<Blob> {
  const { toBlob } = await import("html-to-image");
  // Fonte do próprio aparelho: embutir a fonte da página deixava a geração lenta no celular.
  const opts = { pixelRatio: 3, backgroundColor: "#ffffff", skipFonts: true, style: { margin: "0", fontFamily: "Arial, Helvetica, sans-serif" } };
  // O Safari só inclui a logo a partir da segunda renderização.
  if (/^((?!chrome|android).)*safari/i.test(navigator.userAgent)) await toBlob(el, opts);
  const blob = await toBlob(el, opts);
  if (!blob) throw new Error("Imagem do comprovante vazia");
  return blob;
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

import { describe, expect, it, vi } from "vitest";
import { chatOnly, receiptFileName, sendReceiptImage } from "@/lib/receipt-image";

const blob = new Blob(["x"], { type: "image/png" });

describe("comprovante como imagem no WhatsApp", () => {
  it("compartilha o arquivo de imagem quando o aparelho aceita", async () => {
    const share = vi.fn(async (_d: ShareData) => {}), download = vi.fn();
    expect(await sendReceiptImage(blob, "c.png", { share, canShare: () => true }, download)).toBe("shared");
    expect(share.mock.calls[0]?.[0].files?.[0]?.type).toBe("image/png");
    expect(share.mock.calls[0]?.[0].text).toBeUndefined();
    expect(download).not.toHaveBeenCalled();
  });
  it("baixa a imagem quando o aparelho não compartilha arquivos", async () => {
    const download = vi.fn();
    expect(await sendReceiptImage(blob, "c.png", {}, download)).toBe("downloaded");
    expect(download).toHaveBeenCalledWith(blob, "c.png");
  });
  it("não baixa nada quando o usuário cancela o envio", async () => {
    const download = vi.fn();
    const share = async () => { throw Object.assign(new Error("x"), { name: "AbortError" }); };
    expect(await sendReceiptImage(blob, "c.png", { share, canShare: () => true }, download)).toBe("cancelled");
    expect(download).not.toHaveBeenCalled();
  });
  it("nomeia o arquivo pelo número do pedido e abre a conversa sem texto", () => {
    expect(receiptFileName(42)).toBe("comprovante-00042.png");
    expect(chatOnly("https://wa.me/5565984221489?text=oi")).toBe("https://wa.me/5565984221489");
  });
});

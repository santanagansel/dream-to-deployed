import { describe, expect, it } from "vitest";
import { installMode } from "@/lib/install";
import { parseAmount } from "@/lib/financeiro";

const android = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36";

describe("instalação do aplicativo em Ajuda", () => {
  it("avisa quando o aplicativo já está instalado", () => {
    expect(installMode({ ua: android, standalone: true, hasPrompt: true })).toBe("installed");
  });
  it("oferece o botão de instalar quando o navegador permite", () => {
    expect(installMode({ ua: android, standalone: false, hasPrompt: true })).toBe("prompt");
  });
  it("manda abrir no Chrome quando aberto por dentro do WhatsApp", () => {
    expect(installMode({ ua: `${android} WhatsApp/2.24`, standalone: false, hasPrompt: false })).toBe("inapp");
    expect(installMode({ ua: "Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36", standalone: false, hasPrompt: false })).toBe("inapp");
  });
  it("mostra os passos do menu no Android e do Safari no iPhone", () => {
    expect(installMode({ ua: android, standalone: false, hasPrompt: false })).toBe("android");
    expect(installMode({ ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/604.1", standalone: false, hasPrompt: false })).toBe("ios");
  });
});

describe("valor da despesa rápida", () => {
  it("aceita vírgula ou ponto", () => {
    expect(parseAmount("45,90")).toBe(45.9);
    expect(parseAmount(" 120.5 ")).toBe(120.5);
  });
  it("recusa vazio, zero, negativo e texto", () => {
    for (const v of ["", "  ", "0", "-5", "abc"]) expect(parseAmount(v)).toBeNull();
  });
});

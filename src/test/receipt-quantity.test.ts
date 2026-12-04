import { describe, expect, it } from "vitest";
import { formatReceiptQuantity } from "@/components/comprovante";

describe("precisão de peso no comprovante", () => {
  it("preserva os gramas de 12,345 KG sem arredondar para 12,35", () => {
    expect(formatReceiptQuantity(12.345)).toBe("12,345");
  });

  it("mantém duas casas para pesos sem uma terceira casa significativa", () => {
    expect(formatReceiptQuantity(10.65)).toBe("10,65");
    expect(formatReceiptQuantity(23)).toBe("23,00");
  });

  it("mostra a precisão de um grama", () => {
    expect(formatReceiptQuantity(0.001)).toBe("0,001");
  });
});
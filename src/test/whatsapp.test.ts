import { describe, expect, it } from "vitest";
import { deliveryMessage, PORTAL_URL, waLink } from "@/lib/whatsapp";
describe("waLink", () => {
  it("adiciona 55 a número sem DDI", () => expect(waLink("(65) 98422-1489", "oi")).toBe("https://wa.me/5565984221489?text=oi"));
  it("mantém número com DDI", () => expect(waLink("+55 65 98422-1489", "oi")).toBe("https://wa.me/5565984221489?text=oi"));
  it("sem número retorna null", () => expect(waLink("", "oi")).toBeNull());
});
describe("deliveryMessage", () => {
  it("monta resumo da entrega com total e link do Portal da Escola", () => {
    const msg = deliveryMessage({
      company: "Sítio Boa Colheita",
      school: "Escola Municipal Centro",
      date: "2026-12-11",
      order: 12,
      items: [{ product_name: "Alface", quantity: 10, unit_price: 4.5, unit: "KG" }],
    });
    expect(msg).toContain("Entrega realizada — Sítio Boa Colheita");
    expect(msg).toContain("Pedido: #00012");
    expect(msg).toContain("• Alface: 10 KG x R$ 4,50 = R$ 45,00");
    expect(msg).toContain("*TOTAL: R$ 45,00*");
    expect(msg).toContain(PORTAL_URL);
  });
});

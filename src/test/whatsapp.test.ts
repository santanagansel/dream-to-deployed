import { describe, expect, it } from "vitest";
import { waLink } from "@/lib/whatsapp";
describe("waLink", () => {
  it("adiciona 55 a número sem DDI", () => expect(waLink("(65) 98422-1489", "oi")).toBe("https://wa.me/5565984221489?text=oi"));
  it("mantém número com DDI", () => expect(waLink("+55 65 98422-1489", "oi")).toBe("https://wa.me/5565984221489?text=oi"));
  it("sem número retorna null", () => expect(waLink("", "oi")).toBeNull());
});

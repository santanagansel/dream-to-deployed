import { describe, expect, it, vi } from "vitest";
import { canEditDelivery, editedDeliveryTotal, parseDeliveryQuantity, saveDeliveryEdit, validateDeliveryEdit } from "@/lib/delivery-edit";
import type { HistoryDelivery } from "@/lib/delivery-history";

const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: mocks.rpc } }));
const delivery: HistoryDelivery = {
  id: "delivery", order_number: 155, delivery_date: "2026-12-02", school_id: "school", school_name: "Escola", total: 70, schools: null,
  delivery_items: [
    { id: "alface", product_name: "Alface", quantity: 10, unit_price: 5, subtotal: 50 },
    { id: "banana", product_name: "Banana", quantity: 4, unit_price: 5, subtotal: 20 },
  ],
};
describe("Correção de entregas", () => {
  it("retira produto recusado e recalcula usando o preço original", () => {
    const items = [{ id: "alface", quantity: 10 }];
    validateDeliveryEdit(delivery, items);
    expect(editedDeliveryTotal(delivery, items)).toBe(50);
  });
  it("reduz de 10 para 6 kg e mantém os demais produtos", () => {
    expect(editedDeliveryTotal(delivery, [{ id: "alface", quantity: 6 }, { id: "banana", quantity: 4 }])).toBe(50);
  });
  it("bloqueia a entrega inteira quando um produto já foi faturado", () => {
    const invoiced = { ...delivery, delivery_items: delivery.delivery_items.map((i, n) => ({ ...i, invoice_id: n === 0 ? "invoice" : null })) };
    expect(canEditDelivery(invoiced)).toBe(false);
    expect(() => validateDeliveryEdit(invoiced, [{ id: "banana", quantity: 3 }])).toThrow();
  });
  it("não permite remover todos os produtos", () => {
    expect(() => validateDeliveryEdit(delivery, [])).toThrow();
  });
  it("aceita vírgula e até três casas, mas rejeita quantidade inválida", () => {
    expect(parseDeliveryQuantity("1,125")).toBe(1.125);
    validateDeliveryEdit(delivery, [{ id: "alface", quantity: 1.125 }]);
    for (const quantity of [0, -1, NaN, Infinity, 1.1234]) expect(() => validateDeliveryEdit(delivery, [{ id: "alface", quantity }])).toThrow();
  });
  it("não aceita itens de outra entrega ou duplicados", () => {
    expect(() => validateDeliveryEdit(delivery, [{ id: "outro", quantity: 1 }])).toThrow();
    expect(() => validateDeliveryEdit(delivery, [{ id: "alface", quantity: 1 }, { id: "alface", quantity: 2 }])).toThrow();
  });
  it("salva no mesmo pedido com a versão original para evitar sobrescrita", async () => {
    mocks.rpc.mockResolvedValue({ error: null });
    await saveDeliveryEdit(delivery, [{ id: "alface", quantity: 6 }]);
    expect(mocks.rpc).toHaveBeenCalledWith("edit_delivery", { _delivery_id: "delivery", _items: [{ id: "alface", quantity: 6 }], _expected: [
      { id: "alface", quantity: 10, unit_price: 5 }, { id: "banana", quantity: 4, unit_price: 5 },
    ] });
  });
});
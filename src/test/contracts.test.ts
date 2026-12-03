import { describe, expect, it } from "vitest";
import { deliveredByProduct, exceedsContract, productsForSchool, remainingQty } from "@/lib/contracts";

const products = [
  { id: "a", name: "Tomate", sale_price: 10, unit: "KG" },
  { id: "b", name: "Alface", sale_price: 3, unit: "UN" },
];

describe("contratos por escola", () => {
  it("mostra só os produtos do contrato com o preço do contrato", () => {
    const r = productsForSchool(products, [{ product_id: "a", price: 8.5, contracted_qty: 500 }]);
    expect(r.map((p) => p.id)).toEqual(["a"]);
    expect(r[0]!.price).toBe(8.5);
  });
  it("escola sem contrato mostra todos com preço de venda", () => {
    const r = productsForSchool(products, []);
    expect(r.map((p) => p.price)).toEqual([10, 3]);
  });
  it("saldo desconta entregue e carrinho", () => {
    const d = deliveredByProduct([{ product_id: "a", quantity: 300 }, { product_id: "a", quantity: 80 }]);
    expect(remainingQty(500, d["a"]!, 20)).toBe(100);
    expect(remainingQty(0, 10)).toBeNull();
  });
  it("avisa quando passa do saldo", () => {
    expect(exceedsContract(120, 150)).toBe(true);
    expect(exceedsContract(120, 120)).toBe(false);
    expect(exceedsContract(null, 9999)).toBe(false);
  });
});

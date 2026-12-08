import { describe, expect, it } from "vitest";
import { productsByCategory } from "@/lib/product-categories";

const products = [
  { id: "banana", name: "Banana", category_id: "frutas", group_id: "estadual", sale_price: 7, unit: "KG" },
  { id: "cenoura", name: "Cenoura", category_id: "legumes", group_id: "municipal", sale_price: 5, unit: "KG" },
  { id: "outro", name: "Outro", category_id: null, group_id: null, sale_price: 3, unit: "KG" },
];
describe("Categorias de produtos independentes dos grupos escolares", () => {
  it("oferece todos os produtos sem contrato, independente do antigo grupo", () => {
    expect(productsByCategory(products, [], "").map((p) => p.id)).toEqual(["banana", "cenoura", "outro"]);
  });
  it("filtra frutas pela categoria de produto", () => {
    expect(productsByCategory(products, [], "frutas").map((p) => p.id)).toEqual(["banana"]);
  });
  it("filtra legumes pela categoria de produto", () => {
    expect(productsByCategory(products, [], "legumes").map((p) => p.id)).toEqual(["cenoura"]);
  });
  it("preserva os produtos contratados e o preço da escola", () => {
    expect(productsByCategory(products, [{ product_id: "banana", price: 6.5, contracted_qty: 100 }], ""))
      .toEqual([{ ...products[0], price: 6.5, contracted: 100 }]);
    expect(productsByCategory(products, [{ product_id: "banana", price: 6.5, contracted_qty: 100 }], "legumes")).toEqual([]);
  });
});
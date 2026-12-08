import { productsForSchool, type ContractLine, type Prod } from "@/lib/contracts";

/** School groups never restrict products; contracts and product categories do. */
export function productsByCategory<P extends Prod & { category_id: string | null }>(products: P[], contract: ContractLine[], categoryId: string) {
  return productsForSchool(products, contract).filter((product) => !categoryId || product.category_id === categoryId);
}
import { supabase } from "@/integrations/supabase/client";
import { isInvoiced } from "@/lib/financeiro";
import type { HistoryDelivery } from "@/lib/delivery-history";

export type EditableItem = { id: string; quantity: number };
export const canEditDelivery = (delivery: HistoryDelivery) => !isInvoiced(delivery.delivery_items);
export const parseDeliveryQuantity = (value: string) => Number(value.trim().replace(",", "."));

export function validateDeliveryEdit(delivery: HistoryDelivery, items: EditableItem[]) {
  if (!canEditDelivery(delivery)) throw new Error("Não é permitido editar uma entrega já faturada.");
  if (!items.length) throw new Error("Mantenha pelo menos um produto na entrega.");
  const ids = new Set(delivery.delivery_items.map((i) => i.id));
  if (new Set(items.map((i) => i.id)).size !== items.length || items.some((i) => !ids.has(i.id))) {
    throw new Error("Produtos inválidos para esta entrega.");
  }
  if (items.some((i) => !Number.isFinite(i.quantity) || i.quantity <= 0 || Math.abs(i.quantity * 1000 - Math.round(i.quantity * 1000)) > 0.00001)) {
    throw new Error("Informe quantidades positivas com até três casas decimais.");
  }
}

export function editedDeliveryTotal(delivery: HistoryDelivery, items: EditableItem[]) {
  return items.reduce((sum, item) => {
    const original = delivery.delivery_items.find((i) => i.id === item.id);
    return sum + Math.round(item.quantity * Number(original?.unit_price ?? 0) * 100) / 100;
  }, 0);
}

export async function saveDeliveryEdit(delivery: HistoryDelivery, items: EditableItem[]) {
  validateDeliveryEdit(delivery, items);
  const { error } = await supabase.rpc("edit_delivery", {
    _delivery_id: delivery.id,
    _items: items,
    _expected: delivery.delivery_items.map((i) => ({ id: i.id, quantity: Number(i.quantity), unit_price: Number(i.unit_price) })),
  });
  if (error) throw new Error(error.message);
}
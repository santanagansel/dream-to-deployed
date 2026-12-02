import { supabase } from "@/integrations/supabase/client";

export type HistoryDelivery = {
  id: string;
  order_number: number | null;
  delivery_date: string;
  school_id: string | null;
  school_name: string;
  total: number;
  schools: { whatsapp: string; cnpj: string; city: string } | null;
  delivery_items: { product_name: string; quantity: number; unit_price: number; subtotal: number; unit?: string; invoice_id?: string | null }[];
};

export function filterDeliveries(rows: HistoryDelivery[], start: string, end: string, school: string) {
  return rows.filter((row) => (!start || row.delivery_date >= start)
    && (!end || row.delivery_date <= end)
    && (!school || (row.school_id ?? row.school_name) === school));
}

export async function deleteDelivery(id: string) {
  // The database cascades deletion to delivery_items atomically; owner RLS applies.
  const { data, error } = await supabase.from("deliveries").delete().eq("id", id).select("id").single();
  if (error || !data) throw new Error("Não foi possível excluir a entrega. Tente novamente.");
}
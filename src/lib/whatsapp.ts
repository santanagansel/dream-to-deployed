export type WaItem = { product_name: string; quantity: number; unit_price: number; unit?: string };
export const PORTAL_URL = "https://hortanet.com.br/login";
const brl = (n: number) => `R$ ${n.toFixed(2).replace(".", ",")}`;

export function deliveryMessage(o: { company: string; school: string; date: string; items: WaItem[]; order?: number | null; cnpj?: string; slogan?: string }) {
  const total = o.items.reduce((a, i) => a + i.quantity * i.unit_price, 0);
  const lines = o.items.map((i) => `• ${i.product_name}: ${i.quantity.toString().replace(".", ",")}${i.unit ? " " + i.unit : ""} x ${brl(i.unit_price)} = ${brl(i.quantity * i.unit_price)}`);
  return [`*Entrega realizada${o.company ? " — " + o.company : ""}*`, ...(o.slogan ? [`_${o.slogan}_`] : []),
    ...(o.cnpj ? [`CNPJ: ${o.cnpj}`] : []), ...(o.order ? [`Pedido: #${String(o.order).padStart(5, "0")}`] : []), `Escola: ${o.school}`,
    `Data: ${o.date.split("-").reverse().join("/")}`, "", ...lines, "", `*TOTAL: ${brl(total)}*`, "",
    "Acesse o Portal da Escola para consultar o comprovante detalhado e o saldo do contrato:", PORTAL_URL].join("\n");
}

/** Link do WhatsApp; números brasileiros sem DDI ganham 55. */
export function waLink(phone: string, text: string) {
  let d = phone.replace(/\D/g, "");
  if (!d) return null;
  if (d.length <= 11) d = "55" + d;
  return `https://wa.me/${d}?text=${encodeURIComponent(text)}`;
}

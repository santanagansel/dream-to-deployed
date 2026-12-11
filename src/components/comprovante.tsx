import { useEffect, useState } from "react";
import { toast } from "sonner";
import { createPortal } from "react-dom";
import { MessageCircle, Printer, X } from "lucide-react";
import type { BrandData } from "@/hooks/use-brand";
import { chatOnly, couponPng, downloadBlob, receiptFileName, sendReceiptImage } from "@/lib/receipt-image";

export type Receipt = {
  order_number: number | null; label?: string; date: string; school: string; school_cnpj: string; school_city: string;
  items: { product_name: string; quantity: number; unit_price: number; unit?: string }[];
};
const n2 = (n: number) => n.toFixed(2);
export const formatReceiptQuantity = (n: number) => n.toLocaleString("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 3,
  useGrouping: false,
});

export function ComprovanteView({ r, brand, logoUrl }: { r: Receipt; brand: BrandData; logoUrl: string | null }) {
  const total = r.items.reduce((a, i) => a + i.quantity * i.unit_price, 0);
  const courier = [brand.courier_phone, brand.courier_email].filter(Boolean).join(" / ");
  const cnpjTel = [brand.cnpj && `CNPJ: ${brand.cnpj}`, brand.phone].filter(Boolean).join(" / ");
  return (
    <div id="coupon" className="mx-auto w-[300px] bg-white p-5 text-[12px] text-black">
      <div className="flex items-center gap-2.5 border-b-[1.5px] border-black pb-2.5 mb-4">
        {logoUrl && <img src={logoUrl} alt="" className="size-[65px] shrink-0 object-contain" />}
        <div className="min-w-0 flex-1 font-black">
          <h2 className="mb-0.5 text-[14px] uppercase leading-tight">{brand.company_name || "HortaNet"}</h2>
          {brand.slogan && <span className="mb-1 block text-[10px] italic text-neutral-700">{brand.slogan}</span>}
          {cnpjTel && <p className="text-[9.5px] leading-tight">{cnpjTel}</p>}
          {brand.company_email && <p className="text-[9.5px] leading-tight">{brand.company_email}</p>}
          {courier && <p className="mt-1 border-t-[0.5px] border-black pt-0.5 text-[9.5px] leading-tight">Entr: {courier}</p>}
        </div>
      </div>
      <div className="mb-4 rounded-[5px] border-[1.5px] border-black bg-neutral-50 p-2.5 text-[11.5px] font-black">
        <p className="mb-1">DATA: {r.date.split("-").reverse().join("/")}</p>
        <p className="mb-1">ESCOLA: {r.school}</p>
        <p className="mb-1">CNPJ: {r.school_cnpj || "---"}. CIDADE: {(r.school_city || "---").toUpperCase()}.</p>
        {r.order_number != null && <p>{r.label ?? "PEDIDO"}: #{String(r.order_number).padStart(r.label ? 6 : 5, "0")}</p>}
      </div>
      <table className="mb-4 w-full border-collapse">
        <thead><tr className="border-b-[1.5px] border-black text-left text-[9.5px] font-black uppercase">
          <th className="py-1.5">PRODUTO</th><th className="text-right">QTD</th><th className="text-right">UNIT.</th><th className="text-right">TOTAL</th>
        </tr></thead>
        <tbody>{r.items.map((i, k) => (
          <tr key={k} className="border-b border-dashed border-black text-[10.5px]">
            <td className="py-1 pr-1 font-bold">{i.product_name}</td>
            <td className="whitespace-nowrap text-right">{formatReceiptQuantity(i.quantity)}{i.unit ? ` ${i.unit}` : ""}</td>
            <td className="whitespace-nowrap pl-1.5 text-right">{n2(i.unit_price)}</td>
            <td className="whitespace-nowrap pl-1.5 text-right font-bold">{n2(i.quantity * i.unit_price)}</td>
          </tr>))}</tbody>
      </table>
      <div className="mt-1 border-t-2 border-black pt-2.5 text-right">
        <p className="text-[10px] font-black">TOTAL GERAL</p><h3 className="text-[22px] font-black">R$ {n2(total)}</h3>
      </div>
      <div className="mt-11 text-center">
        <div className="mb-1 border-t-[1.5px] border-black" />
        <p className="text-[10px] font-black uppercase">Assinatura do Recebedor</p>
      </div>
      <p className="mt-6 text-center text-[9px] font-black">HortaNet - Gestão e Tecnologia no Campo</p>
    </div>
  );
}

export function ComprovanteModal({ r, brand, logoUrl, waUrl, onClose, autoPrint }: {
  r: Receipt; brand: BrandData; logoUrl: string | null; waUrl: string | null; onClose: () => void; autoPrint?: boolean;
}) {
  useEffect(() => {
    document.body.classList.add("printing-receipt");
    if (autoPrint) setTimeout(() => window.print(), 600);
    return () => document.body.classList.remove("printing-receipt");
  }, [autoPrint]);
  const [sending, setSending] = useState(false);
  async function sendImage() {
    const el = document.getElementById("coupon");
    if (!el || !waUrl) return;
    setSending(true);
    try {
      const how = await sendReceiptImage(await couponPng(el), receiptFileName(r.order_number), navigator, downloadBlob);
      if (how === "downloaded") {
        toast.success("Imagem do comprovante baixada. Anexe-a na conversa do WhatsApp.", { duration: 8000 });
        window.open(chatOnly(waUrl), "_blank", "noopener");
      }
    } catch { toast.error("Não foi possível gerar a imagem do comprovante."); }
    setSending(false);
  }
  return createPortal(
    <div id="receipt-root" className="fixed inset-0 z-50 overflow-y-auto bg-muted print:static print:bg-white">
      <div className="sticky top-0 flex flex-wrap justify-center gap-3 bg-card p-3 shadow-sm print:hidden">
        <button type="button" onClick={() => window.print()} className="flex items-center gap-2 rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground"><Printer className="size-5" /> IMPRIMIR</button>
        {waUrl && <button type="button" disabled={sending} onClick={() => void sendImage()} className="flex items-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 font-bold text-white disabled:opacity-60"><MessageCircle className="size-5" /> {sending ? "GERANDO…" : "WHATSAPP"}</button>}
        <button type="button" onClick={onClose} className="flex items-center gap-2 rounded-xl bg-neutral-500 px-5 py-3 font-bold text-white"><X className="size-5" /> FECHAR</button>
      </div>
      <div className="p-4 print:p-0"><ComprovanteView r={r} brand={brand} logoUrl={logoUrl} /></div>
    </div>, document.body);
}

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { MessageCircle, Printer, X } from "lucide-react";
import type { BrandData } from "@/hooks/use-brand";

export type Receipt = {
  order_number: number | null; date: string; school: string; school_cnpj: string; school_city: string;
  items: { product_name: string; quantity: number; unit_price: number }[];
};
const n2 = (n: number) => n.toFixed(2);

export function ComprovanteView({ r, brand, logoUrl }: { r: Receipt; brand: BrandData; logoUrl: string | null }) {
  const total = r.items.reduce((a, i) => a + i.quantity * i.unit_price, 0);
  const courier = [brand.courier_phone, brand.courier_email].filter(Boolean).join(" / ");
  return (
    <div className="mx-auto w-full max-w-md bg-white p-6 text-black">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 border-b-2 border-black pb-4">
        {logoUrl ? <img src={logoUrl} alt="" className="h-20 w-24 object-contain" /> : <div />}
        <div className="min-w-0 text-sm">
          <p className="text-xl font-bold uppercase">{brand.company_name}</p>
          {brand.slogan && <p className="font-semibold italic text-neutral-600">{brand.slogan}</p>}
          {brand.cnpj && <p className="font-semibold">CNPJ: {brand.cnpj}</p>}
          {brand.company_email && <p className="font-semibold">{brand.company_email}</p>}
          {brand.phone && <p className="font-semibold">{brand.phone}</p>}
          {courier && <p className="mt-1 border-t border-neutral-400 pt-1 font-semibold">Entr: {courier}</p>}
        </div>
      </div>
      <div className="my-5 space-y-1 rounded-lg border-2 border-black p-4 font-bold uppercase">
        <p>Data: {r.date.split("-").reverse().join("/")}</p>
        <p>Escola: {r.school}</p>
        {(r.school_cnpj || r.school_city) && <p>{r.school_cnpj && `CNPJ: ${r.school_cnpj}. `}{r.school_city && `Cidade: ${r.school_city}.`}</p>}
        {r.order_number != null && <p>Pedido: #{String(r.order_number).padStart(5, "0")}</p>}
      </div>
      <table className="w-full text-sm">
        <thead><tr className="border-b-2 border-black text-left font-bold">
          <th className="py-2">PRODUTO</th><th className="text-right">QTD</th><th className="text-right">UNIT.</th><th className="text-right">TOTAL</th>
        </tr></thead>
        <tbody>{r.items.map((i, k) => (
          <tr key={k} className="border-b border-neutral-300">
            <td className="py-3 font-semibold">{i.product_name}</td><td className="text-right">{n2(i.quantity)}</td>
            <td className="text-right">{n2(i.unit_price)}</td><td className="text-right font-bold">{n2(i.quantity * i.unit_price)}</td>
          </tr>))}</tbody>
      </table>
      <div className="mt-6 border-t-2 border-black pt-2 text-right">
        <p className="font-bold">TOTAL GERAL</p><p className="text-3xl font-bold">R$ {n2(total)}</p>
      </div>
      <p className="mt-16 border-t-2 border-black pt-2 text-center font-bold">ASSINATURA DO RECEBEDOR</p>
      <p className="mt-8 text-center text-xs font-semibold">HortaNet - Gestão e Tecnologia no Campo</p>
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
  return createPortal(
    <div id="receipt-root" className="fixed inset-0 z-50 overflow-y-auto bg-muted print:static print:bg-white">
      <div className="sticky top-0 flex flex-wrap justify-center gap-3 bg-card p-3 shadow-sm print:hidden">
        <button type="button" onClick={() => window.print()} className="flex items-center gap-2 rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground"><Printer className="size-5" /> IMPRIMIR</button>
        {waUrl && <a href={waUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 font-bold text-white"><MessageCircle className="size-5" /> WHATSAPP</a>}
        <button type="button" onClick={onClose} className="flex items-center gap-2 rounded-xl bg-neutral-500 px-5 py-3 font-bold text-white"><X className="size-5" /> FECHAR</button>
      </div>
      <div className="p-4 print:p-0"><ComprovanteView r={r} brand={brand} logoUrl={logoUrl} /></div>
    </div>, document.body);
}

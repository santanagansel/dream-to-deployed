import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { FileDown, Loader2, Printer, X } from "lucide-react";
import { toast } from "sonner";
import type { BrandData } from "@/hooks/use-brand";
import { brDate, buildInvoicePdf, deliverFile, invoiceFileName, invoiceTotal, money, qty, type InvoiceDoc } from "@/lib/invoice-pdf";

function Box({ title, name, lines }: { title: string; name: string; lines: string[] }) {
  return (
    <div className="mb-4 rounded-xl border bg-neutral-50 p-4">
      <p className="mb-2 border-b pb-1 text-xs font-bold uppercase text-primary">{title}</p>
      <p className="font-bold text-neutral-900">{name}</p>
      {lines.filter(Boolean).map((l, i) => <p key={i} className="text-sm text-neutral-600">{l}</p>)}
    </div>
  );
}

export function FaturaModal({ d, brand, logoUrl, onClose }: { d: InvoiceDoc; brand: BrandData; logoUrl: string | null; onClose: () => void }) {
  const [pdf, setPdf] = useState<Blob | null>(null);
  useEffect(() => {
    document.body.classList.add("printing-invoice");
    let alive = true;
    buildInvoicePdf(d, brand, logoUrl).then((b) => alive && setPdf(b)).catch(() => toast.error("Não foi possível preparar o PDF."));
    return () => { alive = false; document.body.classList.remove("printing-invoice"); };
  }, [d, brand, logoUrl]);
  const btn = "flex items-center gap-2 rounded-xl px-4 py-3 font-bold text-white";
  return createPortal(
    <div id="invoice-root" className="fixed inset-0 z-50 overflow-y-auto bg-muted print:static print:bg-white">
      <div className="sticky top-0 z-10 flex flex-wrap justify-center gap-2 bg-card p-3 shadow-sm print:hidden">
        <button type="button" onClick={() => window.print()} className={`${btn} bg-primary`}><Printer className="size-5" /> Imprimir</button>
        <button type="button" disabled={!pdf} onClick={() => pdf && void deliverFile(pdf, invoiceFileName(d))} className={`${btn} bg-highlight disabled:opacity-60`}>
          {pdf ? <FileDown className="size-5" /> : <Loader2 className="size-5 animate-spin" />} Gerar PDF
        </button>
        <button type="button" onClick={onClose} className={`${btn} bg-neutral-500`}><X className="size-5" /> Fechar</button>
      </div>
      <div className="p-3 print:p-0">
        <div id="invoice-doc" className="mx-auto max-w-[210mm] bg-white p-5 text-neutral-900 shadow-sm sm:p-10">
          <div className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
            <div className="min-w-0">{logoUrl ? <img src={logoUrl} alt="" className="h-16 max-w-[160px] object-contain" /> : <p className="font-black">{brand.company_name || "HortaNet"}</p>}</div>
            <div className="text-right">
              <p className="text-3xl font-black text-neutral-400">FATURA</p>
              <p className="text-sm font-bold">Nº #{String(d.number).padStart(6, "0")} | {brDate(d.date)}</p>
              {d.period_start && <p className="text-xs text-neutral-600">Período {brDate(d.period_start)} a {brDate(d.period_end)}</p>}
            </div>
          </div>
          <Box title="Emitente" name={brand.company_name || "HortaNet"} lines={[brand.cnpj && `CNPJ: ${brand.cnpj}`, [brand.address, brand.city].filter(Boolean).join(" - "), [brand.company_email, brand.phone].filter(Boolean).join(" | ")]} />
          <Box title="Destinatário" name={d.school} lines={[d.school_cnpj && `CNPJ: ${d.school_cnpj}`, [d.school_address, d.school_city].filter(Boolean).join(" - ")]} />
          <table className="mb-6 w-full border-collapse text-sm">
            <thead><tr className="bg-neutral-100 text-left text-xs font-bold uppercase text-neutral-500">
              <th className="p-2">Produto</th><th className="p-2 text-right">Qtd</th><th className="p-2 text-right">Unit.</th><th className="p-2 text-right">Total</th>
            </tr></thead>
            <tbody>{d.items.map((i, k) => (
              <tr key={k} className="break-inside-avoid border-b">
                <td className="p-2 font-semibold">{i.product_name}</td>
                <td className="whitespace-nowrap p-2 text-right">{qty(i.quantity)} {i.unit ?? ""}</td>
                <td className="whitespace-nowrap p-2 text-right">{money(i.unit_price)}</td>
                <td className="whitespace-nowrap p-2 text-right font-bold">{money(i.quantity * i.unit_price)}</td>
              </tr>))}</tbody>
          </table>
          <div className="ml-auto flex w-fit items-center gap-4 rounded-xl border bg-neutral-50 px-5 py-3">
            <span className="text-sm font-bold text-neutral-600">TOTAL GERAL</span>
            <span className="text-2xl font-black text-primary">{money(invoiceTotal(d))}</span>
          </div>
          <p className="mt-10 text-center text-xs text-neutral-400">HortaNet - Gestão e Tecnologia no Campo</p>
        </div>
      </div>
    </div>, document.body);
}

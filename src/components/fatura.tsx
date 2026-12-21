import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { FileDown, Loader2, Printer, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { BrandData } from "@/hooks/use-brand";
import { brDate, buildInvoicePdf, deliverFile, invoiceFileName, invoiceTotal, money, qty, type InvoiceDoc } from "@/lib/invoice-pdf";

function Party({ title, name, lines }: { title: string; name: string; lines: string[] }) {
  return <section className="min-w-0 break-inside-avoid">
    <h2 className="mb-2 text-[10px] font-bold uppercase text-invoice-primary">{title}</h2>
    <p className="mb-2 text-sm font-bold wrap-anywhere">{name}</p>
    {lines.filter(Boolean).map((line, index) => <p key={index} className="text-xs leading-relaxed text-invoice-muted wrap-anywhere">{line}</p>)}
  </section>;
}

export function FaturaModal({ d, brand, logoUrl, onClose }: { d: InvoiceDoc; brand: BrandData; logoUrl: string | null; onClose: () => void }) {
  const [pdf, setPdf] = useState<Blob | null>(null);
  const [failed, setFailed] = useState(false);
  const [emitted] = useState(() => new Date().toLocaleString("pt-BR"));
  useEffect(() => {
    document.body.classList.add("printing-invoice");
    let alive = true;
    setPdf(null);
    setFailed(false);
    buildInvoicePdf(d, brand, logoUrl).then((blob) => { if (alive) setPdf(blob); }).catch(() => {
      if (alive) { setFailed(true); toast.error("Não foi possível preparar o PDF. Feche e abra a fatura novamente."); }
    });
    return () => { alive = false; document.body.classList.remove("printing-invoice"); };
  }, [d, brand, logoUrl]);
  const number = String(d.number).padStart(6, "0");
  return createPortal(
    <div id="invoice-root" role="dialog" aria-modal="true" aria-label={`Fatura ${number}`} className="fixed inset-0 z-50 overflow-y-auto bg-muted print:static print:bg-invoice-paper">
      <div className="sticky top-0 z-10 flex justify-center gap-2 border-b bg-card p-3 print:hidden">
        <Button onClick={() => window.print()}><Printer /> Imprimir</Button>
        <Button variant="highlight" disabled={!pdf} onClick={() => { if (pdf) void deliverFile(pdf, invoiceFileName(d)).catch(() => toast.error("Não foi possível salvar o PDF.")); }}>
          {pdf || failed ? <FileDown /> : <Loader2 className="animate-spin" />} Gerar PDF
        </Button>
        <Button variant="outline" size="icon" aria-label="Fechar fatura" title="Fechar fatura" onClick={onClose}><X /></Button>
      </div>
      <div className="p-3 sm:p-6 print:p-0">
        <article id="invoice-doc" className="invoice-document mx-auto max-w-[210mm] bg-invoice-paper p-4 text-invoice-ink shadow-sm sm:p-10">
          <div className="mb-6 flex h-1"><div className="flex-1 bg-invoice-primary" /><div className="w-12 bg-invoice-highlight" /></div>
          <header className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
            <div className="min-w-0 pt-1">{logoUrl ? <img src={logoUrl} alt={brand.company_name || "HortaNet"} className="h-16 w-full max-w-[180px] object-contain object-left" /> : <p className="text-lg font-bold text-invoice-primary wrap-anywhere">{brand.company_name || "HortaNet"}</p>}</div>
            <div className="text-right">
              <h1 className="text-3xl font-bold text-invoice-primary">FATURA</h1>
              <p className="mt-1 text-sm font-bold">Nº {number}</p>
              <p className="mt-1 text-xs text-invoice-muted">Emissão: {brDate(d.date)}</p>
            </div>
          </header>
          {d.period_start && <p className="mb-6 text-xs text-invoice-muted">Período de fornecimento: {brDate(d.period_start)} a {brDate(d.period_end)}</p>}
          {d.fiscal_note_number && <p className="mb-6 text-sm font-bold text-invoice-primary wrap-anywhere">Nota Fiscal: {d.fiscal_note_number}</p>}
          <div className="invoice-parties mb-6 grid grid-cols-1 gap-5 border-b border-invoice-line pb-6 sm:grid-cols-2">
            <Party title="Emitente" name={brand.company_name || "HortaNet"} lines={[brand.cnpj && `CNPJ: ${brand.cnpj}`, brand.address, brand.city, brand.company_email, brand.phone]} />
            <Party title="Destinatário" name={d.school} lines={[d.school_cnpj && `CNPJ: ${d.school_cnpj}`, d.school_address, d.school_city]} />
          </div>
          <table className="w-full table-fixed border-collapse text-[10px] sm:text-xs">
            <colgroup><col className="w-[7%]" /><col className="w-[27%]" /><col className="w-[12%]" /><col className="w-[15%]" /><col className="w-[19%]" /><col className="w-[20%]" /></colgroup>
            <thead className="bg-invoice-primary text-invoice-paper"><tr>
              <th className="text-left">Item</th><th className="text-left">Produto</th><th className="text-left">Un.</th><th className="text-right">Qtd.</th><th className="text-right">Valor unit.</th><th className="text-right">Total</th>
            </tr></thead>
            <tbody>{d.items.map((item, index) => <tr key={index} className="break-inside-avoid border-b border-invoice-line">
              <td className="align-top text-invoice-muted">{String(index + 1).padStart(2, "0")}</td>
              <td className="align-top font-semibold wrap-anywhere">{item.product_name}</td>
              <td className="align-top wrap-anywhere">{item.unit || "—"}</td>
              <td className="text-right align-top tabular-nums wrap-anywhere">{qty(item.quantity)}</td>
              <td className="text-right align-top tabular-nums wrap-anywhere">{money(item.unit_price)}</td>
              <td className="text-right align-top font-bold tabular-nums wrap-anywhere">{money(item.quantity * item.unit_price)}</td>
            </tr>)}</tbody>
          </table>
          <div className="invoice-signature mt-6">
            <div className="ml-auto flex w-fit max-w-full flex-wrap items-center justify-end gap-4 border-l-2 border-invoice-highlight bg-invoice-soft p-4">
              <span className="text-[10px] font-bold text-invoice-muted">TOTAL GERAL</span>
              <span className="text-xl font-bold text-invoice-primary tabular-nums wrap-anywhere">{money(invoiceTotal(d))}</span>
            </div>
            <p className="mt-8 text-xs leading-relaxed text-invoice-muted">Atesto que os produtos descritos nesta fatura foram entregues e conferidos.</p>
            <div className="mt-12 grid grid-cols-[minmax(0,1fr)_auto] gap-6 text-[10px] text-invoice-muted">
              <p className="border-t border-invoice-line pt-2">Assinatura e carimbo do responsável</p>
              <p className="border-t border-invoice-line pt-2">Data: ____ / ____ / ______</p>
            </div>
          </div>
          <footer className="mt-10 border-t border-invoice-line pt-3 text-[9px] text-invoice-muted">Documento gerado pelo HortaNet · {emitted}</footer>
        </article>
      </div>
    </div>, document.body);
}

import { useEffect, useState } from "react";
import { FileDown, Printer } from "lucide-react";
import { toast } from "sonner";
import type { BrandData } from "@/hooks/use-brand";
import { buildReportPdf, reportFileName, type ReportDoc } from "@/lib/report-pdf";
import { deliverFile } from "@/lib/invoice-pdf";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

export function SchoolReport({ doc, brand, logoUrl, onClose }: { doc: ReportDoc; brand: BrandData; logoUrl: string | null; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [emitted] = useState(() => new Date().toLocaleDateString("pt-BR"));
  useEffect(() => {
    document.body.classList.add("printing-school-report");
    return () => document.body.classList.remove("printing-school-report");
  }, []);
  const align = (i: number) => doc.align[i] === "right" ? "text-right" : doc.align[i] === "center" ? "text-center" : "text-left";
  async function download() {
    setBusy(true);
    try { await deliverFile(await buildReportPdf(doc, brand, logoUrl), reportFileName(doc)); }
    catch { toast.error("Não foi possível gerar o PDF. Tente novamente."); }
    finally { setBusy(false); }
  }
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
    <DialogContent id="school-report-root" aria-describedby={undefined} className="inset-0 flex h-dvh max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 p-0 sm:rounded-none print:static print:h-auto print:overflow-visible [&>button]:print:hidden">
      <div className="shrink-0 border-b bg-card p-3 pr-12 print:hidden">
        <DialogTitle className="mb-3 text-heading">{doc.title}</DialogTitle>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => window.print()}><Printer /> Imprimir</Button>
          <Button variant="highlight" disabled={busy} onClick={() => void download()}><FileDown /> {busy ? "Gerando…" : "Baixar / Compartilhar PDF"}</Button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto bg-muted p-3 sm:p-6 print:overflow-visible print:bg-invoice-paper print:p-0">
        <article id="report-doc" className="mx-auto max-w-[210mm] bg-invoice-paper p-4 text-invoice-ink shadow-sm sm:p-8">
          <div className="mb-4 flex h-1.5"><span className="flex-1 bg-invoice-primary" /><span className="w-16 bg-invoice-highlight" /></div>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-b border-invoice-line pb-3">
            <div className="min-w-0">
              {logoUrl && <img src={logoUrl} alt="" className="mb-2 h-12 max-w-32 object-contain" />}
              <p className="font-bold wrap-anywhere">{brand.company_name || "HortaNet"}</p>
              <p className="text-xs text-invoice-muted wrap-anywhere">{[brand.cnpj && `CNPJ: ${brand.cnpj}`, brand.city].filter(Boolean).join(" • ")}</p>
            </div>
            <p className="text-right text-[10px] text-invoice-muted">Emitido em<br />{emitted}</p>
          </div>
          <h2 className="mt-4 text-lg font-black uppercase text-invoice-primary">{doc.title}</h2>
          <p className="whitespace-pre-line text-xs text-invoice-muted wrap-anywhere">{doc.filters}</p>
          {doc.kpis.length > 0 && <div className="my-4 grid grid-cols-2 gap-2">
            {doc.kpis.map((k) => <div key={k.label} className="min-w-0 rounded-lg border-l-4 border-invoice-primary bg-invoice-soft p-3">
              <p className="text-[10px] font-bold uppercase text-invoice-muted">{k.label}</p>
              <p className="font-black text-invoice-primary wrap-anywhere">{k.value}</p>
            </div>)}
          </div>}
          <div className="mt-4 overflow-x-auto print:overflow-visible">
            <table className="w-full text-xs tabular-nums sm:text-sm print:text-[10px]">
              <thead><tr className="bg-invoice-primary text-[10px] uppercase text-invoice-paper">{doc.head.map((h, i) => <th key={i} className={`p-2 ${align(i)}`}>{h}</th>)}</tr></thead>
              <tbody>{doc.rows.map((r, i) => <tr key={i} className="border-b border-invoice-line">{r.map((c, j) => <td key={j} className={`p-2 ${align(j)}`}>{c}</td>)}</tr>)}</tbody>
              {doc.foot && <tfoot><tr className="bg-invoice-soft font-black text-invoice-primary">{doc.foot.map((c, i) => <td key={i} className={`p-2 ${align(i)}`}>{c}</td>)}</tr></tfoot>}
            </table>
          </div>
          <p className="mt-4 border-t border-invoice-line pt-2 text-[10px] text-invoice-muted">Documento gerado pelo HortaNet</p>
        </article>
      </div>
    </DialogContent>
  </Dialog>;
}
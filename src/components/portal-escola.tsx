import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, CheckCircle2, Clock, FileText, LogOut, Package, Receipt as ReceiptIcon, Truck } from "lucide-react";
import { signOutToLogin } from "@/lib/sign-out";
import { useAuth } from "@/hooks/use-auth";
import { getSchoolPortal } from "@/lib/school-portal.functions";
import { filterInvoices, isPaid, portalSummary, type InvoiceFilter } from "@/lib/school-portal";
import { consolidateItems, monthLabel, shiftMonth } from "@/lib/financeiro";
import { buildReportPdf, reportFileName, type ReportDoc } from "@/lib/report-pdf";
import { toast } from "sonner";
import { brDate, deliverFile, money, type InvoiceDoc } from "@/lib/invoice-pdf";
import { ComprovanteModal, formatReceiptQuantity, type Receipt } from "@/components/comprovante";
import { FaturaModal } from "@/components/fatura";
import { BrandLogo } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function PortalEscola() {
  const { session, isSchool, loading } = useAuth();
  const navigate = useNavigate();
  const fetchPortal = useServerFn(getSchoolPortal);
  useEffect(() => {
    if (loading) return;
    if (!session) void navigate({ to: "/login" });
    else if (!isSchool) void navigate({ to: "/painel" });
  }, [loading, session, isSchool, navigate]);
  const q = useQuery({ queryKey: ["school-portal", session?.user.id], queryFn: () => fetchPortal(), enabled: !!session && isSchool });
  const [filter, setFilter] = useState<InvoiceFilter>("todas");
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [invoice, setInvoice] = useState<InvoiceDoc | null>(null);
  const [month, setMonth] = useState(() => new Date().toLocaleDateString("sv-SE").slice(0, 7));
  const [pdfBusy, setPdfBusy] = useState(false);
  const data = q.data?.ok ? q.data : null;
  const sum = useMemo(() => data ? portalSummary(data.deliveries, data.invoices) : null, [data]);

  if (loading || !isSchool || q.isLoading) return <div className="p-10 text-muted-foreground">Carregando…</div>;
  if (!data || !sum) return (
    <div className="p-10 text-center"><p className="text-muted-foreground">{q.data && !q.data.ok ? q.data.error : "Não foi possível carregar o portal."}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <Button variant="outline" onClick={() => void q.refetch()}>Tentar novamente</Button>
        <Button onClick={() => void signOutToLogin()}><LogOut /> Sair e voltar ao login</Button>
      </div></div>
  );
  const { school, brand, logo } = data;
  const inMonth = (d: string | null) => month === "todos" || (d ?? "").slice(0, 7) === month;
  const dels = data.deliveries.filter((d) => inMonth(d.date));
  const invs = filterInvoices(data.invoices, filter).filter((v) => inMonth(v.issue_date));
  const period = month === "todos" ? "Todos os meses" : monthLabel(month);
  const delTotal = Math.round(dels.reduce((a, d) => a + d.total, 0) * 100) / 100;
  async function pdf(doc: ReportDoc) {
    setPdfBusy(true);
    try { await deliverFile(await buildReportPdf(doc, data!.brand, data!.logo), reportFileName(doc)); }
    catch { toast.error("Não foi possível gerar o PDF."); }
    finally { setPdfBusy(false); }
  }
  const who = `Escola: ${data.school.name}${data.school.cnpj ? ` • CNPJ ${data.school.cnpj}` : ""}${data.school.city ? ` • ${data.school.city}` : ""}`;
  const deliveriesPdf = () => pdf({
    title: "Relatório de Entregas", filters: `${who}\nPeríodo: ${period}`,
    kpis: [{ label: "Entregas", value: String(dels.length) }, { label: "Valor entregue", value: money(delTotal) }],
    head: ["Data", "Pedido", "Itens", "Valor"], align: ["left", "left", "right", "right"],
    rows: dels.map((d) => [brDate(d.date), `#${String(d.order_number).padStart(5, "0")}`, d.items.length, money(d.total)]),
    foot: ["", "Total", "", money(delTotal)],
  });
  const contractPdf = () => pdf({
    title: "Saldo de Contrato", filters: who, kpis: [],
    head: ["Produto", "Contratado", "Entregue", "Saldo"], align: ["left", "right", "right", "right"],
    rows: data.contract.map((c) => [c.product_name, `${formatReceiptQuantity(c.contracted)} ${c.unit}`, `${formatReceiptQuantity(c.delivered)} ${c.unit}`, `${formatReceiptQuantity(c.remaining)} ${c.unit}`]),
  });
  const monthBar = (
    <div className="flex items-center justify-between gap-2 rounded-xl bg-card p-2 shadow-sm">
      <Button size="icon" variant="ghost" aria-label="Mês anterior" disabled={month === "todos"} onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft /></Button>
      <span className="min-w-0 truncate text-center font-semibold">{period}</span>
      <div className="flex shrink-0 items-center gap-1">
        <Button size="icon" variant="ghost" aria-label="Próximo mês" disabled={month === "todos"} onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight /></Button>
        <Button size="sm" variant="outline" onClick={() => setMonth(month === "todos" ? new Date().toLocaleDateString("sv-SE").slice(0, 7) : "todos")}>{month === "todos" ? "Mês atual" : "Todos"}</Button>
      </div>
    </div>
  );
  const base = { school: school.name, school_cnpj: school.cnpj, school_city: school.city };

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-primary text-primary-foreground">
        <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-4">
          <div className="flex min-w-0 items-center gap-3">
            {logo ? <img src={logo} alt="" className="size-12 shrink-0 rounded-lg bg-card object-contain p-1" /> : <BrandLogo className="h-12 shrink-0 rounded-lg bg-card p-1" />}
            <div className="min-w-0">
              <p className="truncate text-xs opacity-80">{brand.company_name || "HortaNet"} · Portal da Escola</p>
              <h1 className="truncate text-lg font-bold">{school.name}</h1>
            </div>
          </div>
          <Button variant="outline" size="sm" className="border-destructive/30 bg-destructive/10 font-bold text-destructive hover:bg-destructive/20 hover:text-destructive" onClick={() => void signOutToLogin()}><LogOut /> Sair</Button>
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-5 px-4 py-5">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Kpi icon={Truck} label="Entregas" value={String(sum.deliveries)} />
          <Kpi icon={Package} label="Total entregue" value={money(sum.delivered)} />
          <Kpi icon={Clock} label="Faturas em aberto" value={money(sum.open)} tone="highlight" />
          <Kpi icon={CheckCircle2} label="Faturas pagas" value={money(sum.paid)} />
        </div>
        <Tabs defaultValue="entregas">
          <TabsList className="grid h-11 w-full grid-cols-3">
            <TabsTrigger value="entregas">Entregas</TabsTrigger>
            <TabsTrigger value="faturas">Faturas</TabsTrigger>
            <TabsTrigger value="contrato">Contrato</TabsTrigger>
          </TabsList>
          <TabsContent value="entregas" className="mt-4 space-y-2">
            {monthBar}
            {dels.length > 0 && <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
              <p className="min-w-0 text-sm text-muted-foreground">{dels.length} {dels.length === 1 ? "entrega" : "entregas"} · {money(delTotal)}</p>
              <Button size="sm" variant="highlight" disabled={pdfBusy} onClick={() => void deliveriesPdf()}><FileText /> {pdfBusy ? "Gerando…" : "Relatório (PDF)"}</Button>
            </div>}
            {dels.length === 0 && <Empty text="Nenhuma entrega neste período." />}
            {dels.map((d) => (
              <button key={d.id} type="button" onClick={() => setReceipt({ ...base, order_number: d.order_number, date: d.date, items: d.items })}
                className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl bg-card p-3 text-left shadow-sm transition hover:ring-2 hover:ring-primary/30">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><ReceiptIcon className="size-5" /></span>
                <span className="min-w-0">
                  <span className="block font-semibold">Pedido #{String(d.order_number).padStart(5, "0")}</span>
                  <span className="block truncate text-sm text-muted-foreground">{brDate(d.date)} · {d.items.length} {d.items.length === 1 ? "produto" : "produtos"}</span>
                </span>
                <span className="shrink-0 text-right"><span className="block font-bold">{money(d.total)}</span><span className="text-xs text-primary">Ver comprovante</span></span>
              </button>
            ))}
          </TabsContent>
          <TabsContent value="faturas" className="mt-4 space-y-3">
            {monthBar}
            <div className="flex gap-2">
              {(["todas", "aberto", "pagas"] as const).map((f) => (
                <Button key={f} size="sm" variant={filter === f ? "default" : "outline"} onClick={() => setFilter(f)}>
                  {f === "todas" ? "Todas" : f === "aberto" ? "Em aberto" : "Pagas"}
                </Button>
              ))}
            </div>
            {invs.length === 0 && <Empty text="Nenhuma fatura neste filtro." />}
            {invs.map((v) => (
              <section key={v.id} className="overflow-hidden rounded-xl bg-card shadow-sm">
              <button type="button" onClick={() => setInvoice({ number: v.number, date: v.issue_date, period_start: v.period_start, period_end: v.period_end, fiscal_note_number: v.fiscal_note_number, ...base, school_address: school.address, items: consolidateItems(v.items) })}
                className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl bg-card p-3 text-left shadow-sm transition hover:ring-2 hover:ring-primary/30">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><FileText className="size-5" /></span>
                <span className="min-w-0">
                  <span className="block font-semibold">Fatura #{String(v.number).padStart(6, "0")}</span>
                  <span className="block truncate text-sm text-muted-foreground">
                    {v.period_start ? `${brDate(v.period_start)} a ${brDate(v.period_end)}` : `Emitida em ${brDate(v.issue_date)}`}
                  </span>
                  <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${isPaid(v) ? "bg-primary/15 text-primary" : "bg-highlight/15 text-highlight"}`}>
                    {isPaid(v) ? `Paga em ${brDate(v.paid_at)}` : "Aguardando pagamento"}
                  </span>
                  {isPaid(v) && v.fiscal_note_number && <span className="mt-1 block text-sm font-semibold text-primary wrap-anywhere">Nota Fiscal: {v.fiscal_note_number}</span>}
                </span>
                <span className="shrink-0 text-right"><span className="block font-bold">{money(v.total)}</span><span className="text-xs text-primary">Ver PDF</span></span>
              </button>
              <details className="border-t px-3 py-2">
                <summary className="cursor-pointer text-sm font-semibold text-primary">Comprovantes vinculados ({v.deliveries.length})</summary>
                <p className="my-2 text-xs text-muted-foreground">O comprovante mostra a entrega completa. Uma entrega pode ter produtos em mais de uma fatura.</p>
                {v.deliveries.length === 0 && <p className="text-sm text-muted-foreground">Nenhum comprovante vinculado.</p>}
                {v.deliveries.map((d) => <button key={d.id} type="button" onClick={() => setReceipt({ ...base, order_number: d.order_number, date: d.date, items: d.items })}
                  className="my-2 grid w-full grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-lg border p-3 text-left">
                  <span className="min-w-0"><span className="block font-semibold">Pedido #{String(d.order_number).padStart(5, "0")}</span><span className="block text-xs text-muted-foreground">{brDate(d.date)} · {d.items.length} produtos · Entrega: {money(d.total)}</span></span>
                  <span className="self-center text-xs font-semibold text-primary">Ver comprovante</span>
                </button>)}
              </details>
              </section>
            ))}
          </TabsContent>
          <TabsContent value="contrato" className="mt-4 space-y-3">
            {data.contract.length > 0 && <div className="flex justify-end"><Button size="sm" variant="highlight" disabled={pdfBusy} onClick={() => void contractPdf()}><FileText /> {pdfBusy ? "Gerando…" : "Imprimir / PDF"}</Button></div>}
            {data.contract.length === 0 ? <Empty text="Nenhum contrato cadastrado para esta escola." /> : (
              <div className="overflow-x-auto rounded-xl bg-card shadow-sm">
                <table className="w-full text-sm">
                  <thead><tr className="border-b text-left text-xs uppercase text-muted-foreground">
                    <th className="p-3">Produto</th><th className="p-3 text-right">Contratado</th><th className="p-3 text-right">Entregue</th><th className="p-3 text-right">Saldo</th>
                  </tr></thead>
                  <tbody>{data.contract.map((c) => (
                    <tr key={c.product_name} className="border-b last:border-0">
                      <td className="p-3 font-semibold">{c.product_name}</td>
                      <td className="p-3 text-right">{formatReceiptQuantity(c.contracted)} {c.unit}</td>
                      <td className="p-3 text-right">{formatReceiptQuantity(c.delivered)} {c.unit}</td>
                      <td className={`p-3 text-right font-bold ${c.remaining < 0 ? "text-destructive" : "text-primary"}`}>{formatReceiptQuantity(c.remaining)} {c.unit}</td>
                    </tr>))}</tbody>
                </table>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>
      {receipt && <ComprovanteModal r={receipt} brand={brand} logoUrl={logo} waUrl={null} onClose={() => setReceipt(null)} />}
      {invoice && <FaturaModal d={invoice} brand={brand} logoUrl={logo} onClose={() => setInvoice(null)} />}
    </div>
  );
}

function Kpi({ icon: Icon, label, value, tone }: { icon: typeof Truck; label: string; value: string; tone?: "highlight" }) {
  return (
    <div className="rounded-2xl bg-card p-4 shadow-sm">
      <Icon className={`size-5 ${tone ? "text-highlight" : "text-primary"}`} />
      <p className="mt-2 text-xs text-muted-foreground">{label}</p>
      <p className="truncate text-lg font-bold text-heading">{value}</p>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-xl bg-card p-6 text-center text-muted-foreground">{text}</p>;
}

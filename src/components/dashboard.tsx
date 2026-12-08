import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Clock, CheckCheck, Plus, Printer, ArrowRight, Pencil, Truck, FileText, Wallet, Package, History, ReceiptText } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBrand } from "@/hooks/use-brand";
import { ComprovanteModal, type Receipt } from "@/components/comprovante";
import { historyDeliverySelect, type HistoryDelivery } from "@/lib/delivery-history";
import { canEditDelivery } from "@/lib/delivery-edit";
import { EditarEntrega } from "@/components/editar-entrega";
import { deliveryMessage, waLink } from "@/lib/whatsapp";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { todayISO } from "@/lib/access";
import { dailyDeliverySummary } from "@/lib/dashboard";
import { LancarDespesa } from "@/components/lancar-despesa";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function Stat({ icon: Icon, value, label, bar, highlighted = false }: { icon: LucideIcon; value: string; label: string; bar?: string; highlighted?: boolean }) {
  return (
    <div className={`rounded-3xl border bg-card p-5 text-center ${bar ?? ""}`}>
      <Icon className={`mx-auto size-9 ${highlighted ? "text-highlight" : "text-primary"}`} />
      <p className="mt-3 break-words text-xl font-bold sm:text-3xl">{value}</p>
      <p className="mt-1 text-xs font-semibold uppercase text-muted-foreground">{label}</p>
    </div>
  );
}

export function Dashboard() {
  const [n, setN] = useState({ ar: 0, rm: 0 });
  const [recent, setRecent] = useState<HistoryDelivery[] | null>(null);
  const [error, setError] = useState(false);
  const [daily, setDaily] = useState<{ count: number; total: number } | null>(null);
  const [dailyError, setDailyError] = useState(false);
  const [view, setView] = useState<{ r: Receipt; wa: string | null } | null>(null);
  const [editing, setEditing] = useState<HistoryDelivery | null>(null);
  const [expense, setExpense] = useState(false);
  const { brand, logoUrl, loading: brandLoading } = useBrand();
  async function loadDaily() {
    const today = todayISO();
    try {
      const { data, error: readError } = await supabase.from("deliveries").select("delivery_date,total").eq("delivery_date", today);
      if (readError) throw readError;
      setDaily(dailyDeliverySummary(data ?? [], today));
      setDailyError(false);
    } catch {
      setDailyError(true);
    }
  }
  useEffect(() => {
    void loadDaily();
    const d = new Date();
    const monthStart = new Date(d.getFullYear(), d.getMonth(), 1).toLocaleDateString("en-CA");
    void Promise.all([
      supabase.from("invoices").select("total").eq("status", "pendente"),
      supabase.from("invoices").select("total").eq("status", "pago").gte("paid_at", monthStart),
      supabase.from("deliveries")
        .select(historyDeliverySelect)
        .order("delivery_date", { ascending: false }).order("created_at", { ascending: false }).limit(3),
    ]).then(([ar, rm, deliveries]) => {
      const sum = (rows: { total: number }[] | null) => (rows ?? []).reduce((a, r) => a + Number(r.total), 0);
      setN({ ar: sum(ar.data), rm: sum(rm.data) });
      setRecent(deliveries.data ?? []);
      setError(Boolean(deliveries.error));
    }).catch(() => { setError(true); });
  }, []);
  function openReceipt(d: HistoryDelivery) {
    const items = d.delivery_items.map((i) => ({ product_name: i.product_name, quantity: Number(i.quantity), unit_price: Number(i.unit_price), unit: i.unit ?? "" }));
    const r: Receipt = { order_number: d.order_number, date: d.delivery_date, school: d.school_name,
      school_cnpj: d.schools?.cnpj ?? "", school_city: d.schools?.city ?? "", items };
    const wa = brand.whatsapp_enabled ? waLink(d.schools?.whatsapp ?? "", deliveryMessage({ company: brand.company_name,
      slogan: brand.slogan, cnpj: brand.cnpj, order: d.order_number, school: d.school_name, date: d.delivery_date, items })) : null;
    setView({ r, wa });
  }
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <Stat icon={Clock} value={brl(n.ar)} label="A receber" bar="border-b-4 border-b-highlight" highlighted />
        <Stat icon={CheckCheck} value={brl(n.rm)} label="Recebido (mês)" bar="border-b-4 border-b-primary" />
      </div>
      <section aria-label="Entregas de hoje" className="flex items-center gap-3 border-y border-border py-3" aria-live="polite">
        <Truck className="size-6 shrink-0 text-primary" />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-heading">Entregas de hoje</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {dailyError ? "Não foi possível carregar o resumo." : daily === null ? "Carregando…" : daily.count === 0 ? "Nenhuma entrega registrada hoje" : `${daily.count} ${daily.count === 1 ? "entrega registrada" : "entregas registradas"}`}
          </p>
        </div>
        {!dailyError && daily !== null && <p className="shrink-0 text-sm font-bold text-primary">{brl(daily.total)}</p>}
        {dailyError && <Button variant="ghost" size="sm" onClick={() => void loadDaily()}>Tentar novamente</Button>}
      </section>
      <Button asChild variant="highlight" className="h-14 w-full rounded-2xl text-lg font-bold uppercase shadow-lg shadow-highlight/20 [&_svg]:size-6">
        <Link to="/entrega"><Plus /> Nova Entrega</Link>
      </Button>
      <Button variant="outline" className="h-12 w-full rounded-2xl border-primary/40 text-base font-bold text-primary [&_svg]:size-5" onClick={() => setExpense(true)}>
        <ReceiptText /> Lançar Despesa
      </Button>
      <nav aria-label="Atalhos rápidos" className="grid grid-cols-4 gap-2">
        <Button asChild variant="ghost" className="h-20 min-w-0 flex-col gap-2 px-1 text-xs text-primary [&_svg]:size-6">
          <Link to="/financeiro" search={{ aba: "faturas" }}><FileText />Faturas</Link>
        </Button>
        <Button asChild variant="ghost" className="h-20 min-w-0 flex-col gap-2 px-1 text-xs text-primary [&_svg]:size-6">
          <Link to="/financeiro" search={{ aba: "caixa" }}><Wallet />Caixa</Link>
        </Button>
        <Button asChild variant="ghost" className="h-20 min-w-0 flex-col gap-2 px-1 text-xs text-primary [&_svg]:size-6">
          <Link to="/estoque"><Package />Estoque</Link>
        </Button>
        <Button asChild variant="ghost" className="h-20 min-w-0 flex-col gap-2 px-1 text-xs text-primary [&_svg]:size-6">
          <Link to="/historico"><History />Histórico</Link>
        </Button>
      </nav>
      <section aria-label="Últimas entregas" className="pt-3">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-heading">Últimas entregas</h2>
          <Button asChild variant="ghost" size="sm" className="shrink-0 text-primary">
            <Link to="/historico">Ver todas <ArrowRight className="size-4" /></Link>
          </Button>
        </div>
        {error ? <p role="alert" className="text-sm text-destructive">Não foi possível carregar as entregas.</p>
          : recent === null ? <p className="text-sm text-muted-foreground">Carregando…</p>
          : recent.length === 0 ? <p className="py-3 text-sm text-muted-foreground">Nenhuma entrega registrada.</p>
          : <TooltipProvider><div className="space-y-2">{recent.map((d) => (
            <article key={d.id} className="flex items-center gap-3 rounded-lg border bg-card p-3">
              <div className="min-w-0 flex-1">
                <h3 className="break-words text-sm font-semibold">{d.school_name}</h3>
                <p className="mt-1 text-xs text-muted-foreground">{d.delivery_date.split("-").reverse().join("/")} · {brl(Number(d.total))}</p>
              </div>
              <Tooltip><TooltipTrigger asChild><span tabIndex={canEditDelivery(d) ? -1 : 0}><Button variant="ghost" size="icon" className="size-11 shrink-0 text-primary" disabled={brandLoading || !canEditDelivery(d)}
                aria-label={`Editar entrega ${d.order_number ?? ""}`} onClick={() => setEditing(d)}><Pencil /></Button></span></TooltipTrigger>
                <TooltipContent>{canEditDelivery(d) ? "Editar entrega" : "Entrega faturada: edição bloqueada"}</TooltipContent></Tooltip>
              <Tooltip><TooltipTrigger asChild><Button variant="secondary" size="icon" className="size-11 shrink-0" disabled={brandLoading}
                aria-label={`Ver comprovante da entrega ${d.order_number ?? ""}`} onClick={() => openReceipt(d)}><Printer /></Button></TooltipTrigger>
                <TooltipContent>Ver comprovante e reimprimir</TooltipContent></Tooltip>
            </article>
          ))}</div></TooltipProvider>}
      </section>
      {editing && <EditarEntrega delivery={editing} onClose={() => setEditing(null)} onSaved={(updated) => {
        setRecent((current) => current?.map((d) => d.id === updated.id ? updated : d) ?? []);
        void loadDaily();
        setEditing(null); openReceipt(updated);
      }} />}
      {expense && <LancarDespesa onClose={() => setExpense(false)} />}
      {view && <ComprovanteModal r={view.r} brand={brand} logoUrl={logoUrl} waUrl={view.wa} onClose={() => setView(null)} />}
    </div>
  );
}

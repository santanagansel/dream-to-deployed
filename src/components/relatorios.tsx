import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowLeftRight, BadgeDollarSign, Box, ChartLine, ChevronRight, CircleDollarSign, ClipboardList, FileDown, FileSpreadsheet, FileText, Filter, PackageSearch, Printer, School, TrendingUp, Truck, University, Wallet } from "lucide-react";
import { toast } from "sonner";
import { getRouteApi } from "@tanstack/react-router";
import { loadAccountReport } from "@/lib/account-reports";
import type { Account } from "@/lib/accounts";
import { supabase } from "@/integrations/supabase/client";
import { br, brl, deliveryBillingStatus } from "@/lib/financeiro";
import { closing, consumedPct, expenseDetail, filterByLabel, groupSum, labelOptions, presetRange, profitBy, profitLine, sharePct, type Preset } from "@/lib/reports";
import { deliveredByProduct } from "@/lib/contracts";
import { deliverFile } from "@/lib/invoice-pdf";
import { buildReportXlsx, xlsxFileName } from "@/lib/report-xlsx";
import { buildReportPdf, reportFileName, type Align, type ReportDoc } from "@/lib/report-pdf";
import { useBrand } from "@/hooks/use-brand";
import { BrandMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const route = getRouteApi("/relatorios");
const GROUPS = [
  { k: "financeiro", t: "Financeiro", title: "Financeiro e Contas", description: "Acompanhe suas contas, recebimentos e despesas." },
  { k: "entregas", t: "Entregas", title: "Entregas e Estoque", description: "Confira entregas, produtos, contratos e movimentações de estoque." },
  { k: "resultados", t: "Resultados", title: "Resultados e Lucro", description: "Veja a rentabilidade por produto, por escola e o fechamento do período." },
  { k: "cadastros", t: "Cadastros", title: "Cadastros", description: "Consulte os produtos e as escolas cadastrados no sistema." },
] as const;
const REPORTS = [
  { k: "contas_movimentacao", t: "Movimentação de Contas", i: ArrowLeftRight, g: "financeiro", d: "Entradas, saídas e transferências no período." },
  { k: "contas_saldos", t: "Resumo de Saldos por Conta", i: Wallet, g: "financeiro", d: "Saldos dos bancos e do dinheiro em mãos." },
  { k: "produtos", t: "Produtos Cadastrados", i: Box, g: "cadastros", d: "Produtos, categorias, preços e estoque." },
  { k: "escolas", t: "Escolas Cadastradas", i: School, g: "cadastros", d: "Escolas, grupos e dados de contato." },
  { k: "entregas", t: "Entregas por Escola", i: Truck, g: "entregas", d: "Pedidos entregues e situação de faturamento." },
  { k: "consumo", t: "Consumo de Produtos", i: ChartLine, g: "entregas", d: "Quantidades e valores dos produtos entregues." },
  { k: "contratos", t: "Saldo de Contrato", i: ClipboardList, g: "entregas", d: "Contratado, entregue e saldo de cada produto." },
  { k: "pagamentos", t: "Total Pago por Escola", i: BadgeDollarSign, g: "financeiro", d: "Recebimentos e faturas pagas por escola." },
  { k: "estoque", t: "Movimentação de Estoque", i: PackageSearch, g: "entregas", d: "Entradas e saídas de mercadoria." },
  { k: "despesas", t: "Despesas", i: Filter, g: "financeiro", d: "Despesas por categoria ou lançamento a lançamento." },
  { k: "lucro_produto", t: "Lucro por Produto", i: TrendingUp, g: "resultados", d: "Vendas, custos e margem de cada produto." },
  { k: "lucro_escola", t: "Lucro por Escola", i: University, g: "resultados", d: "Faturamento, custos e lucro por escola." },
  { k: "fechamento", t: "Fechamento (Lucro Real)", i: FileText, g: "resultados", d: "Resultado após custos dos produtos e despesas." },
] as const;
type K = (typeof REPORTS)[number]["k"];
type Table = Omit<ReportDoc, "title" | "filters"> & { cats?: string[]; accounts?: Account[] };
type F = { start: string; end: string; school: string; status: string; mode: "sintetico" | "analitico"; category: string; account: string };
const q3 = (n: number) => Number(n).toLocaleString("pt-BR", { maximumFractionDigits: 3 });
const pct = (n: number) => `${n.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
const sum = <T,>(a: T[], f: (x: T) => number) => a.reduce((s, x) => s + Number(f(x)), 0);
const sel = "h-12 w-full rounded-xl border bg-background px-3";
const A = (s: string) => [...s].map((c) => (c === "r" ? "right" : c === "c" ? "center" : "left")) as Align[];
const PRESETS: [Preset, string][] = [["hoje", "Hoje"], ["semana", "Esta semana"], ["mes", "Este mês"], ["anterior", "Mês anterior"]];

async function build(k: K, f: F): Promise<Table> {
  if (k === "contas_movimentacao" || k === "contas_saldos") return loadAccountReport(k === "contas_movimentacao" ? "movimentacao" : "saldos", f.start, f.end, f.account);
  const range = <T extends { gte: (c: string, v: string) => T; lte: (c: string, v: string) => T }>(q: T, col: string) => {
    let r = q; if (f.start) r = r.gte(col, f.start); if (f.end) r = r.lte(col, f.end); return r;
  };
  if (k === "produtos") {
    const { data } = await supabase.from("products").select("name, unit, cost_price, sale_price, stock, product_categories(name)").order("name");
    const all = data ?? [];
    const d = filterByLabel(all, f.category, (p) => p.product_categories?.name);
    const margin = (p: (typeof d)[number]) => Number(p.sale_price) > 0 ? ((Number(p.sale_price) - Number(p.cost_price)) / Number(p.sale_price)) * 100 : 0;
    return { cats: labelOptions(all, (p) => p.product_categories?.name), kpis: [{ label: "Produtos", value: String(d.length) }, { label: "Margem média", value: pct(d.length ? sum(d, margin) / d.length : 0) }],
      head: ["Produto", "Categoria", "Un.", "Custo", "Venda", "Margem", "Estoque"], align: A("lcc" + "rrrr"),
      rows: d.map((p) => [p.name, p.product_categories?.name ?? "—", p.unit, brl(p.cost_price), brl(p.sale_price), pct(margin(p)), q3(p.stock)]) };
  }
  if (k === "escolas") {
    const { data } = await supabase.from("schools").select("name, cnpj, city, whatsapp, groups(name)").order("name");
    const all = data ?? [];
    const d = filterByLabel(all, f.category, (s) => s.groups?.name);
    return { cats: labelOptions(all, (s) => s.groups?.name), kpis: [{ label: "Escolas", value: String(d.length) }, { label: "Cidades", value: String(new Set(d.map((s) => s.city).filter(Boolean)).size) }],
      head: ["Escola", "Grupo", "CNPJ", "Cidade", "WhatsApp"], align: A("lllll"),
      rows: d.map((s) => [s.name, s.groups?.name ?? "—", s.cnpj || "—", s.city || "—", s.whatsapp || "—"]) };
  }
  if (k === "entregas") {
    let q = range(supabase.from("deliveries").select("order_number, delivery_date, school_id, school_name, total, delivery_items(invoices(status))").order("delivery_date", { ascending: false }), "delivery_date");
    if (f.school) q = q.eq("school_id", f.school);
    const rows = (await q).data ?? [];
    const st = (r: (typeof rows)[number]) => deliveryBillingStatus(r.delivery_items ?? []);
    const want: Record<string, string[]> = { aberto: ["Em aberto", "Parcial"], faturado: ["Faturado", "Parcial"], pago: ["Pago"] };
    const list = rows.filter((r) => !f.status || (want[f.status] ?? []).includes(st(r)));
    const total = sum(list, (r) => r.total);
    return { kpis: [{ label: "Total entregue", value: brl(total) }, { label: "Entregas", value: String(list.length) }, { label: "Ticket médio", value: brl(list.length ? total / list.length : 0) }],
      head: ["Data", "Pedido", "Escola", "Situação", "Total"], align: A("cclcr"),
      rows: list.map((r) => [br(r.delivery_date), `#${String(r.order_number).padStart(5, "0")}`, r.school_name, st(r), brl(r.total)]),
      foot: ["", "", `${list.length} entrega(s)`, "", brl(total)] };
  }
  if (k === "contratos") {
    if (!f.school) return { kpis: [], head: ["Produto"], align: ["left"], rows: [] };
    const [c, it] = await Promise.all([
      supabase.from("school_products").select("product_id, price, contracted_qty, products(name, unit)").eq("school_id", f.school),
      supabase.from("delivery_items").select("product_id, quantity, deliveries!inner(school_id)").eq("deliveries.school_id", f.school),
    ]);
    const done = deliveredByProduct(it.data ?? []);
    const lines = (c.data ?? []).map((l) => ({ ...l, name: l.products?.name ?? "—", unit: l.products?.unit ?? "", del: done[l.product_id] ?? 0 }))
      .sort((a, b) => a.name.localeCompare(b.name));
    const contracted = sum(lines, (l) => l.contracted_qty * l.price), delivered = sum(lines, (l) => Math.min(l.del, l.contracted_qty || l.del) * l.price);
    return { kpis: [{ label: "Valor contratado", value: brl(contracted) }, { label: "Valor entregue", value: brl(delivered) }, { label: "Execução", value: pct(consumedPct(contracted, delivered)) }],
      head: ["Produto", "Un.", "Preço", "Contratado", "Entregue", "Saldo", "Consumido"], align: A("lcrrrrr"),
      rows: lines.map((l) => [l.name, l.unit, brl(l.price), q3(l.contracted_qty), q3(l.del), q3(Number(l.contracted_qty) - l.del), pct(consumedPct(Number(l.contracted_qty), l.del))]),
      foot: ["Total", "", "", brl(contracted), brl(delivered), brl(contracted - delivered), pct(consumedPct(contracted, delivered))] };
  }
  if (k === "consumo" || k === "fechamento" || k === "lucro_produto" || k === "lucro_escola") {
    let q = range(supabase.from("delivery_items").select("product_name, unit, quantity, subtotal, products(cost_price), deliveries!inner(id, delivery_date, school_id, school_name)"), "deliveries.delivery_date");
    if (f.school) q = q.eq("deliveries.school_id", f.school);
    const items = (await q).data ?? [];
    if (k === "consumo") {
      const g = groupSum(items, (i) => `${i.product_name}|${i.unit}`, (i) => i.subtotal, (i) => i.quantity);
      const total = sum(g, (x) => x.total);
      return { kpis: [{ label: "Valor total", value: brl(total) }, { label: "Produtos", value: String(g.length) }, { label: "Mais vendido", value: g[0]?.key.split("|")[0] ?? "—" }],
        head: ["Produto", "Un.", "Quantidade", "Preço médio", "Valor", "Part."], align: A("lcrrrr"),
        rows: g.map((x) => { const [n, u] = x.key.split("|"); return [n ?? "", u ?? "", q3(x.qty), brl(x.qty ? x.total / x.qty : 0), brl(x.total), pct(sharePct(x.total, total))]; }),
        foot: ["Total", "", "", "", brl(total), "100%"] };
    }
    if (k === "lucro_produto" || k === "lucro_escola") {
      const byProduct = k === "lucro_produto";
      const g = profitBy(items, (i) => byProduct ? `${i.product_name}|${i.unit}` : i.deliveries.school_name || "Sem escola",
        (i) => i.subtotal, (i) => Number(i.quantity) * Number(i.products?.cost_price ?? 0), (i) => i.quantity, (i) => i.deliveries.id);
      const t = profitLine({ sales: sum(g, (x) => x.sales), cost: sum(g, (x) => x.cost) });
      const kpis = [{ label: "Lucro", value: brl(t.profit) }, { label: "Total vendido", value: brl(t.sales) }, { label: "Custo dos produtos", value: brl(t.cost) }, { label: "Margem", value: pct(t.margin) }];
      const money = (x: { sales: number; cost: number; profit: number; margin: number }) => [brl(x.sales), brl(x.cost), brl(x.profit), pct(x.margin)];
      if (byProduct) return { kpis, head: ["Produto", "Un.", "Qtd.", "Venda", "Custo", "Lucro", "Margem"], align: A("lcrrrrr"),
        rows: g.map((x) => { const [n, u] = x.key.split("|"); return [n ?? "", u ?? "", q3(x.qty), ...money(x)]; }), foot: ["Total", "", "", ...money(t)] };
      return { kpis, head: ["Escola", "Entregas", "Faturamento", "Custo", "Lucro", "Margem"], align: A("lcrrrr"),
        rows: g.map((x) => [x.key, x.count, ...money(x)]), foot: ["Total", new Set(items.map((i) => i.deliveries.id)).size, ...money(t)] };
    }
    const ex = (await range(supabase.from("cash_entries").select("category, amount").eq("kind", "saida"), "entry_date")).data ?? [];
    const c = closing({ sales: sum(items, (i) => i.subtotal), cost: sum(items, (i) => Number(i.quantity) * Number(i.products?.cost_price ?? 0)), expenses: sum(ex, (e) => e.amount) });
    const m = (v: number) => pct(sharePct(v, c.sales));
    const cats = groupSum(ex, (e) => e.category, (e) => e.amount);
    return { kpis: [{ label: "Lucro real", value: brl(c.profit) }, { label: "Margem bruta", value: m(c.gross) }, { label: "Margem líquida", value: m(c.profit) }],
      head: ["Descrição", "Valor", "% da receita"], align: A("lrr"),
      rows: [["Receita bruta (entregas)", brl(c.sales), "100%"], ["(−) Custo dos produtos (CMV)", brl(c.cost), m(c.cost)], ["= Lucro bruto", brl(c.gross), m(c.gross)],
        ...cats.map((x) => [`(−) Despesa: ${x.key}`, brl(x.total), m(x.total)]), ["(−) Total de despesas", brl(c.expenses), m(c.expenses)]],
      foot: ["LUCRO REAL", brl(c.profit), m(c.profit)] };
  }
  if (k === "pagamentos") {
    let q = range(supabase.from("invoices").select("school_name, total, school_id, paid_at").eq("status", "pago"), "paid_at");
    if (f.school) q = q.eq("school_id", f.school);
    const d = (await q).data ?? [];
    const g = groupSum(d, (r) => r.school_name, (r) => r.total, () => 1);
    const last = (s: string) => d.filter((r) => r.school_name === s).map((r) => r.paid_at ?? "").sort().pop() ?? "";
    const total = sum(g, (x) => x.total);
    return { kpis: [{ label: "Total recebido", value: brl(total) }, { label: "Faturas pagas", value: String(d.length) }, { label: "Média por fatura", value: brl(d.length ? total / d.length : 0) }],
      head: ["Escola", "Faturas", "Média", "Último pagto.", "Total pago"], align: A("lcrcr"),
      rows: g.map((x) => [x.key, x.qty, brl(x.total / x.qty), br(last(x.key).slice(0, 10)), brl(x.total)]), foot: ["Total", d.length, "", "", brl(total)] };
  }
  if (k === "estoque") {
    let q = supabase.from("stock_movements").select("created_at, product_name, unit, kind, quantity, description, created_by_name").order("created_at", { ascending: false });
    if (f.start) q = q.gte("created_at", `${f.start}T00:00:00`);
    if (f.end) q = q.lte("created_at", `${f.end}T23:59:59`);
    const rows = (await q).data ?? [];
    const inn = rows.filter((m) => m.kind === "entrada").length;
    return { kpis: [{ label: "Movimentos", value: String(rows.length) }, { label: "Entradas", value: String(inn) }, { label: "Saídas", value: String(rows.length - inn) }],
      head: ["Data", "Produto", "Tipo", "Qtd", "Descrição", "Usuário"], align: A("clcrll"),
      rows: rows.map((m) => [new Date(m.created_at).toLocaleDateString("pt-BR"), m.product_name, m.kind === "entrada" ? "▲ Entrada" : "▼ Saída", `${m.kind === "entrada" ? "+" : "−"}${q3(m.quantity)} ${m.unit}`, m.description, m.created_by_name || "—"]) };
  }
  const rows = (await range(supabase.from("cash_entries").select("entry_date, category, description, method, amount").eq("kind", "saida"), "entry_date")).data ?? [];
  const cats = [...new Set(rows.map((r) => r.category))].sort((a, b) => a.localeCompare(b));
  if (f.mode === "analitico") {
    const d = expenseDetail(rows, f.category);
    return { cats, kpis: [{ label: "Total de despesas", value: brl(d.total) }, { label: "Lançamentos", value: String(d.list.length) }, { label: "Média por lançamento", value: brl(d.average) }],
      head: ["Data", "Categoria", "Descrição", "Forma", "Valor"], align: A("clllr"),
      rows: d.list.map((r) => [br(r.entry_date), r.category, r.description || "—", r.method || "—", brl(r.amount)]),
      foot: ["", "", `${d.list.length} lançamento(s)`, "", brl(d.total)] };
  }
  const g = groupSum(rows, (r) => r.category, (r) => r.amount, () => 1);
  const total = sum(g, (x) => x.total);
  return { cats, kpis: [{ label: "Total de despesas", value: brl(total) }, { label: "Lançamentos", value: String(rows.length) }, { label: "Maior categoria", value: g[0]?.key ?? "—" }],
    head: ["Categoria", "Lançamentos", "Total", "Part."], align: A("lcrr"),
    rows: g.map((x) => [x.key, x.qty, brl(x.total), pct(sharePct(x.total, total))]), foot: ["Total", rows.length, brl(total), "100%"] };
}

export function Relatorios() {
  const search = route.useSearch(); const navigate = route.useNavigate();
  const k = REPORTS.find((r) => r.k === search.relatorio)?.k ?? null;
  const group = REPORTS.find((r) => r.k === k)?.g ?? GROUPS.find((g) => g.k === search.grupo)?.k ?? "financeiro";
  const f = useMemo<F>(() => ({ start: search.inicio ?? "", end: search.fim ?? "", school: search.escola ?? "", status: search.situacao ?? "", mode: search.modo === "analitico" ? "analitico" : "sintetico", category: search.categoria ?? "", account: search.conta ?? "" }), [search]);
  const setK = (value: K | null) => void navigate({ search: (prev) => ({ ...prev, relatorio: value ?? undefined, ...((value === "contas_movimentacao" || value === "contas_saldos") && !prev.inicio && !prev.fim ? { inicio: presetRange("mes").start, fim: presetRange("mes").end } : {}) }) });
  const setF = (value: F) => void navigate({ search: (prev) => ({ ...prev, inicio: value.start || undefined, fim: value.end || undefined, escola: value.school || undefined, situacao: value.status || undefined, modo: value.mode, categoria: value.category || undefined, conta: value.account || undefined }) });
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);
  const [schools, setSchools] = useState<{ id: string; name: string }[]>([]);
  const [table, setTable] = useState<Table | null>(null);
  const [busy, setBusy] = useState(false);
  const { brand, logoUrl } = useBrand();
  useEffect(() => { void supabase.from("schools").select("id, name").order("name").then(({ data }) => setSchools(data ?? [])); }, []);
  useEffect(() => {
    if (!k) return; let alive = true; setTable(null); setLoadError("");
    void build(k, f).then((t) => { if (alive) setTable(t); }).catch((error: unknown) => { if (alive) { const message = error instanceof Error ? error.message : "Não foi possível carregar o relatório."; setLoadError(message); toast.error(message); } });
    return () => { alive = false; };
  }, [k, f, retry]);
  useEffect(() => {
    const on = () => document.body.classList.add("printing-report"), off = () => document.body.classList.remove("printing-report");
    addEventListener("beforeprint", on); addEventListener("afterprint", off);
    return () => { removeEventListener("beforeprint", on); removeEventListener("afterprint", off); off(); };
  }, []);
  const cur = REPORTS.find((r) => r.k === k);

  if (!cur) return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-heading">Relatórios</h1>
        <p className="mt-1 text-sm text-muted-foreground">Escolha uma área e abra o relatório que deseja consultar.</p>
      </div>
      <Tabs value={group} onValueChange={(value) => void navigate({ search: (prev) => ({ ...prev, grupo: value }) })}>
        <TabsList aria-label="Áreas dos relatórios" className="grid h-auto w-full grid-cols-4 gap-1 rounded-xl p-1.5">
          {GROUPS.map((g) => <TabsTrigger key={g.k} value={g.k} className="min-w-0 px-1 py-3 text-xs sm:text-sm data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">{g.t}</TabsTrigger>)}
        </TabsList>
        {GROUPS.map((g) => <TabsContent key={g.k} value={g.k} className="mt-5 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-heading">{g.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{g.description}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {REPORTS.filter((r) => r.g === g.k).map((r) => (
              <button key={r.k} type="button" onClick={() => setK(r.k)} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left shadow-sm transition-colors hover:border-primary/40 hover:bg-secondary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
                <span className="grid size-11 place-items-center rounded-xl bg-secondary text-primary"><r.i aria-hidden="true" className="size-5" /></span>
                <span className="min-w-0"><b className="block text-sm text-heading">{r.t}</b><span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{r.d}</span></span>
                <ChevronRight aria-hidden="true" className="size-4 text-muted-foreground" />
              </button>
            ))}
          </div>
        </TabsContent>)}
      </Tabs>
    </div>
  );
  const byAccount = k === "contas_movimentacao" || k === "contas_saldos";
  const dates = k !== "produtos" && k !== "escolas" && k !== "contratos";
  const bySchool = k === "entregas" || k === "consumo" || k === "pagamentos" || k === "fechamento" || k === "contratos" || k === "lucro_produto" || k === "lucro_escola";
  const schoolName = schools.find((s) => s.id === f.school)?.name;
  const analytic = k === "despesas" && f.mode === "analitico";
  const title = k === "despesas" ? `Despesas — ${analytic ? "Analítico" : "Sintético por categoria"}` : cur.t;
  const pick = k === "escolas" ? "Grupo" : k === "produtos" || analytic ? "Categoria" : null;
  const pickAll = k === "escolas" ? "Todos os grupos" : k === "produtos" ? "Todas as categorias" : "Todas";
  const catOptions = [...new Set([...(table?.cats ?? []), ...(f.category ? [f.category] : [])])];
  const filters = [dates && (f.start || f.end ? `Período: ${br(f.start) || "início"} a ${br(f.end) || "hoje"}` : "Período: todo o histórico"),
    bySchool && `Escola: ${schoolName ?? (k === "contratos" ? "—" : "Todas")}`,
    k === "entregas" && f.status && `Situação: ${({ pago: "Pagas", faturado: "Faturadas", aberto: "Em aberto" } as Record<string, string>)[f.status] ?? ""}`,
    byAccount && `Conta: ${table?.accounts?.find((a) => a.id === f.account)?.name ?? (f.account ? "Selecionada" : "Todas")}`,
    pick && `${pick}: ${f.category || pickAll}`].filter(Boolean).join("   •   ") || "Cadastro completo";
  const doc: ReportDoc | null = table && { ...table, title, filters };
  const pdf = async () => {
    if (!doc) return; setBusy(true);
    try { await deliverFile(await buildReportPdf(doc, brand, logoUrl), reportFileName(doc)); }
    catch { toast.error("Não foi possível gerar o PDF."); } finally { setBusy(false); }
  };
  const excel = async () => {
    if (!doc) return; setBusy(true);
    try { await deliverFile(await buildReportXlsx(doc, brand.company_name || "HortaNet"), xlsxFileName(doc)); }
    catch { toast.error("Não foi possível gerar a planilha."); } finally { setBusy(false); }
  };
  const empty = !!table && table.rows.length === 0 && !(byAccount && table.accounts?.length);
  const al = (i: number) => (doc?.align[i] === "right" ? "text-right" : doc?.align[i] === "center" ? "text-center" : "text-left");
  return (
    <div className="space-y-4">
      <div className="space-y-3 print:hidden">
        <Button variant="outline" className="h-12 w-full justify-start gap-2 border-primary/40 text-base font-semibold text-primary sm:w-auto" onClick={() => void navigate({ search: (prev) => ({ ...prev, relatorio: undefined, grupo: group, categoria: undefined, conta: undefined }) })}><ArrowLeft className="size-5" /> Voltar aos relatórios</Button>
        <h1 className="text-xl font-bold text-heading">{cur.t}</h1>
      </div>
      {(dates || bySchool || pick) && (
        <div className="grid grid-cols-2 gap-3 rounded-2xl bg-card p-4 shadow-sm print:hidden">
          {dates && <>
            <div className="col-span-2 flex flex-wrap gap-2">
              {PRESETS.map(([p, l]) => <Button key={p} type="button" size="sm" variant="outline" className="rounded-full" onClick={() => setF({ ...f, ...presetRange(p) })}>{l}</Button>)}
              {(f.start || f.end) && <Button type="button" size="sm" variant="ghost" className="rounded-full" onClick={() => setF({ ...f, start: "", end: "" })}>Limpar</Button>}
            </div>
            <div><Label>Início</Label><Input aria-label="Início" type="date" className="h-12" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></div>
            <div><Label>Fim</Label><Input aria-label="Fim" type="date" className="h-12" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} /></div></>}
          {byAccount && <div className="col-span-2"><Label>Conta</Label>
            <select aria-label="Conta" className={sel} value={f.account} onChange={(e) => setF({ ...f, account: e.target.value })}>
              <option value="">Todas as contas</option>{table?.accounts?.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            <p className="mt-2 text-xs text-muted-foreground">Transferências ficam separadas de receitas e despesas. Lançamentos antigos sem conta vinculada não entram nestes relatórios. Contas iniciadas no período incluem seu saldo inicial.</p>
          </div>}
          {bySchool && <div className={k === "entregas" ? "" : "col-span-2"}><Label>Escola</Label>
            <select aria-label="Escola" className={sel} value={f.school} onChange={(e) => setF({ ...f, school: e.target.value })}>
              <option value="">{k === "contratos" ? "Selecione a escola" : "Todas"}</option>{schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>}
          {k === "entregas" && <div><Label>Situação</Label>
            <select aria-label="Situação" className={sel} value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
              <option value="">Todas</option><option value="aberto">Em aberto</option><option value="faturado">Faturadas</option><option value="pago">Pagas</option></select></div>}
          {k === "despesas" && <div className="col-span-2"><Label>Tipo de relatório</Label>
            <div className="grid grid-cols-2 gap-2">
              {(["sintetico", "analitico"] as const).map((m) => (
                <Button key={m} type="button" className="h-12" aria-pressed={f.mode === m} variant={f.mode === m ? "default" : "outline"} onClick={() => setF({ ...f, mode: m })}>{m === "sintetico" ? "Sintético" : "Analítico"}</Button>))}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{analytic ? "Lista todos os lançamentos, um por linha." : "Soma as despesas por categoria."}</p></div>}
          {pick && <div className="col-span-2"><Label>{pick}</Label>
            <select aria-label={pick} className={sel} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
              <option value="">{pickAll}</option>{catOptions.map((c) => <option key={c}>{c}</option>)}</select></div>}
        </div>
      )}
      <div className="grid grid-cols-3 gap-2 print:hidden [&>button]:min-w-0 [&>button]:px-2">
        <Button variant="outline" className="h-12" disabled={!doc || empty} onClick={() => window.print()}><Printer className="size-4" /> Imprimir</Button>
        <Button variant="highlight" className="h-12" disabled={!doc || empty || busy} onClick={() => void pdf()}><FileDown className="size-4" /> {busy ? "Gerando…" : "Gerar PDF"}</Button>
        <Button variant="outline" className="h-12" disabled={!doc || empty || busy} onClick={() => void excel()}><FileSpreadsheet className="size-4" /> Excel</Button>
      </div>
      <div id="report-doc" className="rounded-2xl bg-invoice-paper p-4 text-invoice-ink shadow-sm sm:p-6">
        <div className="mb-4 flex h-1.5 overflow-hidden rounded-full"><span className="flex-1 bg-invoice-primary" /><span className="w-16 bg-invoice-highlight" /></div>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 border-b border-invoice-line pb-3">
          <div className="flex min-w-0 items-center gap-3">
            {logoUrl ? <img src={logoUrl} alt="" className="h-12 w-auto max-w-20 shrink-0 object-contain" /> : <BrandMark className="size-10 shrink-0" />}
            <div className="min-w-0">
              <p className="truncate font-bold">{brand.company_name || "HortaNet"}</p>
              <p className="truncate text-xs text-invoice-muted">{[brand.cnpj && `CNPJ: ${brand.cnpj}`, brand.city].filter(Boolean).join(" • ")}</p>
            </div>
          </div>
          <p className="text-right text-[10px] text-invoice-muted">Emitido em<br />{new Date().toLocaleDateString("pt-BR")}</p>
        </div>
        <h2 className="mt-3 text-lg font-black uppercase text-invoice-primary">{title}</h2>
        <p className="text-xs text-invoice-muted">{filters}</p>
        {loadError ? <div role="alert" className="py-6"><p>{loadError}</p><Button variant="outline" className="mt-3" onClick={() => setRetry((n) => n + 1)}>Tentar novamente</Button></div> : !table ? <p className="py-6 text-invoice-muted">Carregando…</p> : empty ? (
          <p className="py-6 text-center text-invoice-muted">{k === "contratos" && !f.school ? "Selecione uma escola para ver o saldo do contrato." : "Nada encontrado."}</p>
        ) : (<>
          {table.kpis.length > 0 && <div className="my-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {table.kpis.map((x, i) => (
              <div key={x.label} className={`min-w-0 rounded-lg border-l-4 bg-invoice-soft p-3 ${i === 0 ? "border-invoice-highlight" : "border-invoice-primary"}`}>
                <p className="text-[10px] font-bold uppercase text-invoice-muted">{x.label}</p>
                <p className="truncate font-black text-invoice-primary">{x.value}</p>
              </div>))}
          </div>}
          {byAccount && !table.rows.length && <p className="my-4 text-sm text-invoice-muted">Nenhuma movimentação no período. Os saldos estão no resumo acima.</p>}
          <div className="overflow-x-auto">
            <table className="w-full text-sm tabular-nums print:text-[10px]">
              <thead><tr className="bg-invoice-primary text-[10px] uppercase text-invoice-paper">{table.head.map((h, i) => <th key={h} className={`whitespace-nowrap p-2 ${al(i)}`}>{h}</th>)}</tr></thead>
              <tbody>{table.rows.map((r, i) => <tr key={i} className="border-b border-invoice-line">{r.map((c, j) => <td key={j} className={`p-2 ${al(j)} ${j > 0 && doc?.align[j] === "right" ? "whitespace-nowrap" : ""}`}>{c}</td>)}</tr>)}</tbody>
              {table.foot && <tfoot><tr className="bg-invoice-soft font-black text-invoice-primary">{table.foot.map((c, j) => <td key={j} className={`whitespace-nowrap p-2 ${al(j)}`}>{c}</td>)}</tr></tfoot>}
            </table>
          </div>
        </>)}
        <p className="mt-4 border-t border-invoice-line pt-2 text-[10px] text-invoice-muted">Documento gerado pelo HortaNet</p>
      </div>
    </div>
  );
}

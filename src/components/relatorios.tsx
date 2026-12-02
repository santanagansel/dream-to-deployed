import { useEffect, useState } from "react";
import { ArrowLeft, BadgeDollarSign, Box, ChartLine, FileText, Filter, Printer, School, Shuffle, Truck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { br, brl } from "@/lib/financeiro";
import { closing, groupSum } from "@/lib/reports";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const REPORTS = [
  { k: "produtos", t: "Produtos Cadastrados", i: Box },
  { k: "escolas", t: "Escolas Cadastradas", i: School },
  { k: "entregas", t: "Entregas por Escola", i: Truck },
  { k: "consumo", t: "Consumo de Produtos", i: ChartLine },
  { k: "pagamentos", t: "Total Pago por Escola", i: BadgeDollarSign },
  { k: "estoque", t: "Movimentação de Estoque", i: Shuffle },
  { k: "despesas", t: "Despesas por Categoria", i: Filter },
  { k: "fechamento", t: "Fechamento (Lucro Real)", i: FileText },
] as const;
type K = (typeof REPORTS)[number]["k"];
type Table = { head: string[]; rows: (string | number)[][]; foot?: (string | number)[] };
const q3 = (n: number) => Number(n).toLocaleString("pt-BR", { maximumFractionDigits: 3 });
const sel = "h-12 w-full rounded-xl border bg-background px-3";

async function build(k: K, f: { start: string; end: string; school: string; status: string }): Promise<Table> {
  const range = <T extends { gte: (c: string, v: string) => T; lte: (c: string, v: string) => T }>(q: T, col: string) => {
    let r = q; if (f.start) r = r.gte(col, f.start); if (f.end) r = r.lte(col, f.end); return r;
  };
  if (k === "produtos") {
    const { data } = await supabase.from("products").select("name, unit, cost_price, sale_price, stock, groups(name)").order("name");
    return { head: ["Produto", "Grupo", "Custo", "Venda", "Estoque"], rows: (data ?? []).map((p) => [p.name, p.groups?.name ?? "—", brl(p.cost_price), brl(p.sale_price), `${q3(p.stock)} ${p.unit}`]) };
  }
  if (k === "escolas") {
    const { data } = await supabase.from("schools").select("name, cnpj, city, whatsapp, groups(name)").order("name");
    return { head: ["Escola", "Grupo", "CNPJ", "Cidade", "WhatsApp"], rows: (data ?? []).map((s) => [s.name, s.groups?.name ?? "—", s.cnpj || "—", s.city || "—", s.whatsapp || "—"]) };
  }
  if (k === "entregas") {
    let q = range(supabase.from("deliveries").select("order_number, delivery_date, school_id, school_name, total, invoices(status)").order("delivery_date", { ascending: false }), "delivery_date");
    if (f.school) q = q.eq("school_id", f.school);
    const rows = (await q).data ?? [];
    const st = (r: (typeof rows)[number]) => r.invoices?.status === "pago" ? "Pago" : r.invoices ? "Faturado" : "Em aberto";
    const list = rows.filter((r) => !f.status || (f.status === "pago" ? st(r) === "Pago" : st(r) !== "Pago"));
    return { head: ["Data", "Pedido", "Escola", "Situação", "Total"], rows: list.map((r) => [br(r.delivery_date), `#${String(r.order_number).padStart(5, "0")}`, r.school_name, st(r), brl(r.total)]),
      foot: ["", "", `${list.length} entrega(s)`, "", brl(list.reduce((a, r) => a + Number(r.total), 0))] };
  }
  if (k === "consumo" || k === "fechamento") {
    let q = range(supabase.from("delivery_items").select("product_name, unit, quantity, subtotal, products(cost_price), deliveries!inner(delivery_date, school_id)"), "deliveries.delivery_date");
    if (f.school) q = q.eq("deliveries.school_id", f.school);
    const items = (await q).data ?? [];
    if (k === "consumo") {
      const g = groupSum(items, (i) => `${i.product_name}|${i.unit}`, (i) => i.subtotal, (i) => i.quantity);
      return { head: ["Produto", "Quantidade", "Valor"], rows: g.map((x) => [x.key.split("|")[0] ?? "", `${q3(x.qty)} ${x.key.split("|")[1] ?? ""}`, brl(x.total)]), foot: ["Total", "", brl(g.reduce((a, x) => a + x.total, 0))] };
    }
    const ex = (await range(supabase.from("cash_entries").select("amount").eq("kind", "saida"), "entry_date")).data ?? [];
    const c = closing({
      sales: items.reduce((a, i) => a + Number(i.subtotal), 0),
      cost: items.reduce((a, i) => a + Number(i.quantity) * Number(i.products?.cost_price ?? 0), 0),
      expenses: ex.reduce((a, e) => a + Number(e.amount), 0),
    });
    return { head: ["Descrição", "Valor"], rows: [["Vendas (entregas)", brl(c.sales)], ["(−) Custo dos produtos", brl(c.cost)], ["= Lucro bruto", brl(c.gross)], ["(−) Despesas do caixa", brl(c.expenses)]], foot: ["LUCRO REAL", brl(c.profit)] };
  }
  if (k === "pagamentos") {
    let q = range(supabase.from("invoices").select("school_name, total, school_id").eq("status", "pago"), "paid_at");
    if (f.school) q = q.eq("school_id", f.school);
    const g = groupSum((await q).data ?? [], (r) => r.school_name, (r) => r.total, () => 1);
    return { head: ["Escola", "Faturas pagas", "Total pago"], rows: g.map((x) => [x.key, x.qty, brl(x.total)]), foot: ["Total", "", brl(g.reduce((a, x) => a + x.total, 0))] };
  }
  if (k === "estoque") {
    let q = supabase.from("stock_movements").select("created_at, product_name, unit, kind, quantity, description, created_by_name").order("created_at", { ascending: false });
    if (f.start) q = q.gte("created_at", `${f.start}T00:00:00`);
    if (f.end) q = q.lte("created_at", `${f.end}T23:59:59`);
    const rows = (await q).data ?? [];
    return { head: ["Data", "Produto", "Tipo", "Qtd", "Descrição", "Usuário"], rows: rows.map((m) => [new Date(m.created_at).toLocaleDateString("pt-BR"), m.product_name, m.kind === "entrada" ? "Entrada" : "Saída", `${q3(m.quantity)} ${m.unit}`, m.description, m.created_by_name || "—"]) };
  }
  const rows = (await range(supabase.from("cash_entries").select("category, amount").eq("kind", "saida"), "entry_date")).data ?? [];
  const g = groupSum(rows, (r) => r.category, (r) => r.amount, () => 1);
  return { head: ["Categoria", "Lançamentos", "Total"], rows: g.map((x) => [x.key, x.qty, brl(x.total)]), foot: ["Total", "", brl(g.reduce((a, x) => a + x.total, 0))] };
}

export function Relatorios() {
  const [k, setK] = useState<K | null>(null);
  const [f, setF] = useState({ start: "", end: "", school: "", status: "" });
  const [schools, setSchools] = useState<{ id: string; name: string }[]>([]);
  const [table, setTable] = useState<Table | null>(null);
  useEffect(() => { void supabase.from("schools").select("id, name").order("name").then(({ data }) => setSchools(data ?? [])); }, []);
  useEffect(() => { if (!k) return; setTable(null); void build(k, f).then(setTable); }, [k, f]);
  const cur = REPORTS.find((r) => r.k === k);

  if (!cur) return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-heading">Relatórios</h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {REPORTS.map((r) => (
          <button key={r.k} type="button" onClick={() => setK(r.k)} className="flex flex-col items-center gap-3 rounded-2xl bg-card p-4 text-center shadow-sm hover:bg-secondary">
            <span className="grid size-12 place-items-center rounded-full bg-secondary text-primary"><r.i className="size-6" /></span>
            <b className="text-sm">{r.t}</b>
          </button>
        ))}
      </div>
    </div>
  );
  const dates = k !== "produtos" && k !== "escolas";
  const bySchool = k === "entregas" || k === "consumo" || k === "pagamentos" || k === "fechamento";
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 print:hidden">
        <Button variant="ghost" size="icon" aria-label="Voltar" onClick={() => setK(null)}><ArrowLeft className="size-5" /></Button>
        <h1 className="truncate text-xl font-bold text-heading">{cur.t}</h1>
        <Button onClick={() => window.print()}><Printer className="size-4" /> Imprimir</Button>
      </div>
      {(dates || bySchool) && (
        <div className="grid grid-cols-2 gap-3 rounded-2xl bg-card p-4 shadow-sm print:hidden">
          {dates && <><div><Label>Início</Label><Input aria-label="Início" type="date" className="h-12" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></div>
            <div><Label>Fim</Label><Input aria-label="Fim" type="date" className="h-12" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} /></div></>}
          {bySchool && <div className={k === "entregas" ? "" : "col-span-2"}><Label>Escola</Label>
            <select aria-label="Escola" className={sel} value={f.school} onChange={(e) => setF({ ...f, school: e.target.value })}>
              <option value="">Todas</option>{schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>}
          {k === "entregas" && <div><Label>Situação</Label>
            <select aria-label="Situação" className={sel} value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
              <option value="">Todas</option><option value="pago">Pagas</option><option value="aberto">Em aberto</option></select></div>}
        </div>
      )}
      <div className="overflow-x-auto rounded-2xl bg-card p-2 shadow-sm print:p-0 print:shadow-none">
        <h2 className="hidden text-center font-black print:block">{cur.t}{f.start || f.end ? ` — ${br(f.start) || "…"} a ${br(f.end) || "…"}` : ""}</h2>
        {!table ? <p className="p-4 text-muted-foreground">Carregando…</p> : table.rows.length === 0 ? <p className="p-4 text-center text-muted-foreground">Nada encontrado.</p> : (
          <table className="w-full text-sm print:text-[10px]">
            <thead><tr className="border-b text-left text-xs uppercase text-muted-foreground print:text-black">{table.head.map((h) => <th key={h} className="p-2">{h}</th>)}</tr></thead>
            <tbody>{table.rows.map((r, i) => <tr key={i} className="border-b last:border-0">{r.map((c, j) => <td key={j} className="p-2">{c}</td>)}</tr>)}</tbody>
            {table.foot && <tfoot><tr className="border-t-2 font-black">{table.foot.map((c, j) => <td key={j} className="p-2">{c}</td>)}</tr></tfoot>}
          </table>
        )}
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Clock, CheckCheck, Package, School, Plus, LineChart, PieChart } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function Stat({ icon: Icon, value, label, bar, highlighted = false }: { icon: LucideIcon; value: string; label: string; bar?: string; highlighted?: boolean }) {
  return (
    <div className={`rounded-3xl border bg-card p-5 text-center ${bar ?? ""}`}>
      <Icon className={`mx-auto size-9 ${highlighted ? "text-highlight" : "text-primary"}`} />
      <p className="mt-3 truncate text-2xl font-bold sm:text-3xl">{value}</p>
      <p className="mt-1 text-xs font-semibold uppercase text-muted-foreground">{label}</p>
    </div>
  );
}

function Empty({ icon: Icon, title }: { icon: LucideIcon; title: string }) {
  return (
    <section className="rounded-3xl border bg-card p-5">
      <h2 className="flex items-center gap-2 text-lg font-bold text-heading"><Icon className="size-5" /> {title}</h2>
      <div className="mt-4 grid h-48 place-items-center rounded-2xl border border-dashed text-sm text-muted-foreground">
        Os dados aparecem aqui quando houver entregas registradas.
      </div>
    </section>
  );
}

export function Dashboard() {
  const [n, setN] = useState({ p: 0, s: 0, ar: 0, rm: 0 });
  useEffect(() => {
    const d = new Date();
    const monthStart = new Date(d.getFullYear(), d.getMonth(), 1).toLocaleDateString("en-CA");
    void Promise.all([
      supabase.from("products").select("id", { count: "exact", head: true }),
      supabase.from("schools").select("id", { count: "exact", head: true }),
      supabase.from("invoices").select("total").eq("status", "pendente"),
      supabase.from("invoices").select("total").eq("status", "pago").gte("paid_at", monthStart),
    ]).then(([p, s, ar, rm]) => {
      const sum = (rows: { total: number }[] | null) => (rows ?? []).reduce((a, r) => a + Number(r.total), 0);
      setN({ p: p.count ?? 0, s: s.count ?? 0, ar: sum(ar.data), rm: sum(rm.data) });
    });
  }, []);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <Stat icon={Clock} value={brl(n.ar)} label="A receber" bar="border-b-4 border-b-highlight" highlighted />
        <Stat icon={CheckCheck} value={brl(n.rm)} label="Recebido (mês)" bar="border-b-4 border-b-primary" />
        <Stat icon={Package} value={String(n.p)} label="Produtos" />
        <Stat icon={School} value={String(n.s)} label="Escolas" />
      </div>
      <Button asChild variant="highlight" className="h-14 w-full rounded-2xl text-lg font-bold uppercase shadow-lg shadow-highlight/20 [&_svg]:size-6">
        <Link to="/entrega"><Plus /> Nova Entrega</Link>
      </Button>
      <Empty icon={LineChart} title="Evolução de Vendas" />
      <Empty icon={PieChart} title="Top 5 Produtos (R$)" />
    </div>
  );
}

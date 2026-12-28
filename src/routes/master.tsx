import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, FileDown, MessageCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, type Profile } from "@/hooks/use-auth";
import { useBrand } from "@/hooks/use-brand";
import { todayISO } from "@/lib/access";
import { br, brl, monthLabel, shiftMonth } from "@/lib/financeiro";
import { bonusExpiry, chargeMessage, daysLeft, monthSummary, renewExpiry, subStatus, type SubStatus } from "@/lib/subscriptions";
import { waLink } from "@/lib/whatsapp";
import { deliverFile } from "@/lib/invoice-pdf";
import { buildReportPdf, reportFileName, type ReportDoc } from "@/lib/report-pdf";
import { Brand } from "@/components/brand";
import { VideosAdmin } from "@/components/videos-admin";
import { DownloadsAdmin } from "@/components/downloads-admin";
import { ComunicadosAdmin } from "@/components/comunicados";
import { CentralAdmin } from "@/components/central-admin";
import { ADMIN_TABS, isAdminTab, type AdminTab } from "@/lib/admin-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useServerFn } from "@tanstack/react-start";
import { resetUserPassword } from "@/lib/admin.functions";

export const Route = createFileRoute("/master")({
  validateSearch: (s: Record<string, unknown>): { aba?: AdminTab } => (isAdminTab(s["aba"]) ? { aba: s["aba"] } : {}),
  head: () => ({
    meta: [
      { title: "Administração — HortaNet" },
      { name: "description", content: "Área do master: acessos, assinaturas, Central do Produtor, vídeos, downloads e comunicados." },
      { property: "og:title", content: "Administração — HortaNet" },
      { property: "og:description", content: "Área do master: acessos, assinaturas, Central do Produtor, vídeos, downloads e comunicados." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Master,
});

type Pay = { id: string; customer_id: string; amount: number; paid_at: string; ref_month: string; new_expires_at: string };

const label: Record<SubStatus, [string, "secondary" | "destructive" | "default" | "outline"]> = {
  pending: ["Aguardando", "secondary"],
  blocked: ["Bloqueado", "destructive"],
  expired: ["Vencido", "destructive"],
  due_soon: ["Vencendo", "outline"],
  active: ["Em dia", "default"],
};
type Group = "ativos" | "inativos";
const ACTIVE: SubStatus[] = ["active", "due_soon"];
const groupOf = (s: SubStatus): Group => (ACTIVE.includes(s) ? "ativos" : "inativos");
const filtersByGroup: Record<Group, [SubStatus | "all", string][]> = {
  ativos: [["all", "Todos"], ["active", "Em dia"], ["due_soon", "Vencendo"]],
  inativos: [["all", "Todos"], ["pending", "Aguardando"], ["expired", "Vencidos"], ["blocked", "Bloqueados"]],
};

function Master() {
  const { session, isMaster, loading } = useAuth();
  const navigate = useNavigate();
  const aba = Route.useSearch().aba ?? "clientes";
  const { brand, logoUrl } = useBrand();
  const [rows, setRows] = useState<Profile[]>([]);
  const [pays, setPays] = useState<Pay[]>([]);
  const [edit, setEdit] = useState<Record<string, { phone?: string; fee?: string; date?: string }>>({});
  const [filter, setFilter] = useState<SubStatus | "all">("all");
  const [group, setGroup] = useState<Group>("ativos");
  const [pix, setPix] = useState("");
  const [payFor, setPayFor] = useState<Profile | null>(null);
  const [payForm, setPayForm] = useState({ amount: "", paid_at: "", ref: "", expires: "" });
  const [histFor, setHistFor] = useState<Profile | null>(null);
  const [month, setMonth] = useState(todayISO().slice(0, 7));
  const resetFn = useServerFn(resetUserPassword);
  const today = todayISO();

  const load = useCallback(async () => {
    const [{ data: p }, { data: s }, { data: b }, { data: sa }] = await Promise.all([
      supabase.from("profiles").select("*").neq("id", session?.user.id ?? "").order("created_at", { ascending: false }),
      supabase.from("subscription_payments").select("id,customer_id,amount,paid_at,ref_month,new_expires_at").order("paid_at", { ascending: false }),
      supabase.from("brand_settings").select("pix_key").maybeSingle(),
      supabase.from("school_accounts").select("user_id"),
    ]);
    // School portal logins are not subscribers.
    const schools = new Set((sa ?? []).map((x) => x.user_id));
    setRows((p ?? []).filter((x) => !schools.has(x.id)));
    setPays(s ?? []);
    setPix(b?.pix_key ?? "");
  }, [session]);

  useEffect(() => {
    if (loading) return;
    if (!session || !isMaster) void navigate({ to: "/painel" });
    else void load();
  }, [loading, session, isMaster, navigate, load]);

  async function update(id: string, patch: Partial<Profile>, msg: string) {
    const { error } = await supabase.from("profiles").update(patch).eq("id", id);
    if (error) { toast.error("Não foi possível salvar."); return; }
    toast.success(msg);
    setEdit((e) => { const n = { ...e }; delete n[id]; return n; });
    void load();
  }

  async function savePix() {
    const { error } = await supabase.from("brand_settings").upsert({ user_id: session!.user.id, pix_key: pix.trim() }, { onConflict: "user_id" });
    if (error) toast.error("Não foi possível salvar a chave Pix."); else toast.success("Chave Pix salva.");
  }

  async function resetPassword(r: Profile) {
    const pwd = window.prompt(`Nova senha provisória para ${r.full_name || r.email} (mínimo 6 caracteres):`);
    if (!pwd) return;
    if (pwd.length < 6) { toast.error("A senha precisa ter pelo menos 6 caracteres."); return; }
    try {
      const res = await resetFn({ data: { userId: r.id, password: pwd } });
      if (res.ok) toast.success("Senha redefinida. Passe a senha provisória ao usuário.");
      else toast.error(res.error);
    } catch { toast.error("Não foi possível redefinir a senha."); }
  }

  function openPay(r: Profile) {
    setPayFor(r);
    setPayForm({ amount: String(r.monthly_fee || ""), paid_at: today, ref: monthLabel(today.slice(0, 7)), expires: renewExpiry(r, today) });
  }
  async function confirmPay() {
    if (!payFor) return;
    const amount = Number(payForm.amount.replace(",", "."));
    if (!(amount >= 0) || !payForm.expires) { toast.error("Confira o valor e o novo vencimento."); return; }
    const { error } = await supabase.rpc("register_subscription_payment", {
      _customer_id: payFor.id, _amount: amount, _paid_at: payForm.paid_at, _ref_month: payForm.ref, _new_expires: payForm.expires,
    });
    if (error) { toast.error("Não foi possível registrar o pagamento."); return; }
    toast.success(`Pagamento registrado. Novo vencimento: ${br(payForm.expires)}.`);
    setPayFor(null);
    void load();
  }

  function charge(r: Profile) {
    const link = waLink(r.phone, chargeMessage({ name: r.full_name || r.email, fee: Number(r.monthly_fee), expires: r.expires_at, pix, company: r.company }));
    if (!link) { toast.error("Cadastre o telefone do cliente primeiro."); return; }
    window.open(link, "_blank", "noopener");
  }

  const lastPay = useMemo(() => {
    const m = new Map<string, string>();
    for (const p of pays) if (!m.has(p.customer_id)) m.set(p.customer_id, p.paid_at);
    return m;
  }, [pays]);
  const counts = useMemo(() => {
    const c: Partial<Record<SubStatus, number>> = {};
    for (const r of rows) { const s = subStatus(r, today); c[s] = (c[s] ?? 0) + 1; }
    return c;
  }, [rows, today]);
  const summary = monthSummary(rows.map((r) => ({ ...r, monthly_fee: Number(r.monthly_fee) })), pays, month, today);
  const shown = rows.filter((r) => { const st = subStatus(r, today); return groupOf(st) === group && (filter === "all" || st === filter); });
  const groupCount = (g: Group) => rows.filter((r) => groupOf(subStatus(r, today)) === g).length;
  const name = (id: string) => { const r = rows.find((x) => x.id === id); return r ? r.full_name || r.email : "—"; };
  const monthPays = pays.filter((p) => p.paid_at.startsWith(month));

  async function pdf(kind: "recebidas" | "previsao" | "raiox") {
    const kpis = [{ label: "Previsto", value: brl(summary.previsto) }, { label: "Recebido", value: brl(summary.recebido) }, { label: "A receber", value: brl(summary.aReceber) }, { label: "Em atraso", value: brl(summary.atraso) }];
    const doc: ReportDoc = kind === "recebidas" ? {
      title: "Mensalidades Recebidas", filters: `Mês: ${monthLabel(month)}`, kpis: [{ label: "Pagamentos", value: String(monthPays.length) }, { label: "Total recebido", value: brl(summary.recebido) }],
      head: ["Data", "Cliente", "Referência", "Valor"], align: ["left", "left", "left", "right"],
      rows: monthPays.map((p) => [br(p.paid_at), name(p.customer_id), p.ref_month, brl(Number(p.amount))]), foot: ["", "", "Total", brl(summary.recebido)],
    } : kind === "previsao" ? {
      title: "Previsao e Inadimplencia", filters: `Mês: ${monthLabel(month)}`, kpis,
      head: ["Cliente", "Vencimento", "Situação", "Mensalidade"], align: ["left", "left", "left", "right"],
      rows: rows.filter((r) => r.status === "approved").map((r) => [r.full_name || r.email, br(r.expires_at), label[subStatus(r, today)][0], brl(Number(r.monthly_fee))]),
      foot: ["", "", "Previsto", brl(summary.previsto)],
    } : {
      title: "Raio-X dos Assinantes", filters: `Posição em ${br(today)}`, kpis: [{ label: "Assinantes", value: String(rows.length) }, { label: "Em dia", value: String(counts.active ?? 0) }, { label: "Vencendo", value: String(counts.due_soon ?? 0) }, { label: "Vencidos", value: String(counts.expired ?? 0) }],
      head: ["Cliente", "Empresa", "Telefone", "Mensalidade", "Vencimento", "Situação", "Último pgto."], align: ["left", "left", "left", "right", "left", "left", "left"],
      rows: rows.map((r) => [r.full_name || r.email, r.company, r.phone, brl(Number(r.monthly_fee)), br(r.expires_at), label[subStatus(r, today)][0], br(lastPay.get(r.id) ?? null) || "—"]),
    };
    try { await deliverFile(await buildReportPdf(doc, brand, logoUrl), reportFileName(doc)); }
    catch { toast.error("Não foi possível gerar o PDF."); }
  }

  if (loading || !session || !isMaster) return <div className="p-10 text-muted-foreground">Carregando…</div>;

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b bg-card px-4 py-3 sm:px-6">
        <Brand />
        <Button asChild variant="ghost"><Link to="/painel">Voltar ao painel</Link></Button>
      </header>
      <main className="mx-auto max-w-5xl p-4 sm:p-6">
        <h1 className="text-2xl font-bold">Administração</h1>
        <p className="text-muted-foreground">Área exclusiva do master: acessos, assinaturas e o conteúdo que você publica.</p>

        {(aba === "clientes" || aba === "relatorios") && <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[["Em dia", counts.active ?? 0, "text-primary"], ["Vencendo (3 dias)", counts.due_soon ?? 0, "text-highlight"], ["Vencidos", counts.expired ?? 0, "text-destructive"], ["Previsão mensal", brl(summary.previsto), "text-heading"]].map(([t, v, c]) => (
            <div key={String(t)} className="rounded-xl border bg-card p-3">
              <p className="text-xs font-semibold uppercase text-muted-foreground">{t}</p>
              <p className={`mt-1 text-xl font-bold ${c}`}>{v}</p>
            </div>
          ))}
        </div>}

        <Tabs value={aba} onValueChange={(v) => { if (isAdminTab(v)) void navigate({ to: "/master", search: { aba: v }, resetScroll: false }); }} className="mt-6">
          <TabsList className="grid h-auto w-full grid-cols-2 gap-1 sm:grid-cols-3">
            {ADMIN_TABS.map(([k, l]) => <TabsTrigger key={k} value={k} className="h-auto whitespace-normal py-2">{l}</TabsTrigger>)}
          </TabsList>
          <TabsContent value="central"><CentralAdmin /></TabsContent>
          <TabsContent value="comunicados"><ComunicadosAdmin /></TabsContent>
          <TabsContent value="videos"><VideosAdmin /></TabsContent>
          <TabsContent value="downloads"><DownloadsAdmin /></TabsContent>

          <TabsContent value="clientes" className="space-y-4">
            <div className="grid gap-2 rounded-xl border bg-card p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <div className="min-w-0">
                <Label htmlFor="pix">Sua chave Pix (vai nas mensagens de cobrança)</Label>
                <Input id="pix" value={pix} onChange={(e) => setPix(e.target.value)} placeholder="CPF, e-mail, telefone ou chave aleatória" />
              </div>
              <Button variant="outline" onClick={() => void savePix()}>Salvar chave</Button>
            </div>

            <Tabs value={group} onValueChange={(v) => { setGroup(v as Group); setFilter("all"); }}>
              <TabsList className="w-full sm:w-auto">
                <TabsTrigger value="ativos" className="flex-1">Ativos ({groupCount("ativos")})</TabsTrigger>
                <TabsTrigger value="inativos" className="flex-1">Inativos ({groupCount("inativos")})</TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="flex flex-wrap gap-2">
              {filtersByGroup[group].map(([k, l]) => (
                <Button key={k} size="sm" variant={filter === k ? "default" : "outline"} onClick={() => setFilter(k)}>
                  {l}{k !== "all" && counts[k] ? ` (${counts[k]})` : ""}
                </Button>
              ))}
            </div>

            {shown.length === 0 && <p className="text-muted-foreground">Nenhum cliente neste filtro.</p>}
            {shown.map((r) => {
              const st = subStatus(r, today);
              const [txt, variant] = label[st];
              const e = edit[r.id] ?? {};
              const phone = e.phone ?? r.phone;
              const fee = e.fee ?? (Number(r.monthly_fee) ? String(r.monthly_fee) : "");
              const date = e.date ?? r.expires_at ?? "";
              const set = (k: "phone" | "fee" | "date", v: string) => setEdit((x) => ({ ...x, [r.id]: { ...x[r.id], [k]: v } }));
              const left = r.expires_at ? daysLeft(r.expires_at, today) : null;
              return (
                <div key={r.id} className="space-y-3 rounded-xl border bg-card p-4">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{r.full_name || r.email}</p>
                      <p className="truncate text-sm text-muted-foreground">{r.email} · {r.company || "sem empresa"}</p>
                      <p className="text-sm text-muted-foreground">
                        Vence {br(r.expires_at) || "—"}{left !== null && r.status === "approved" ? (left >= 0 ? ` · faltam ${left} dia(s)` : ` · atrasado ${-left} dia(s)`) : ""}
                        {lastPay.get(r.id) ? ` · último pgto. ${br(lastPay.get(r.id)!)}` : ""}
                      </p>
                    </div>
                    <Badge variant={variant} className="shrink-0">{txt}</Badge>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <div><Label htmlFor={`p-${r.id}`}>WhatsApp</Label><Input id={`p-${r.id}`} inputMode="tel" value={phone} placeholder="(65) 99999-9999" onChange={(ev) => set("phone", ev.target.value)} /></div>
                    <div><Label htmlFor={`f-${r.id}`}>Mensalidade (R$)</Label><Input id={`f-${r.id}`} inputMode="decimal" value={fee} placeholder="0,00" onChange={(ev) => set("fee", ev.target.value)} /></div>
                    <div><Label htmlFor={`d-${r.id}`}>Vence em</Label><Input id={`d-${r.id}`} type="date" value={date} onChange={(ev) => set("date", ev.target.value)} /></div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => update(r.id, {
                      phone: phone.trim(), monthly_fee: Number(fee.replace(",", ".")) || 0,
                      ...(r.status === "pending" || date ? { status: "approved" as const, expires_at: date || renewExpiry(r, today) } : {}),
                    }, r.status === "pending" ? "Acesso liberado." : "Dados salvos.")}>
                      {r.status === "pending" ? "Autorizar" : "Salvar"}
                    </Button>
                    <Button size="sm" variant="highlight" onClick={() => openPay(r)}>Confirmar pagamento</Button>
                    <Button size="sm" variant="outline" onClick={() => { const d = bonusExpiry(r, today); void update(r.id, { status: "approved", expires_at: d }, `+3 dias liberados até ${br(d)}.`); }}>
                      +3 dias (prazo/teste)
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => charge(r)}><MessageCircle className="size-4" /> Cobrar</Button>
                    <Button size="sm" variant="outline" onClick={() => setHistFor(r)}>Histórico</Button>
                    <Button size="sm" variant="outline" onClick={() => void resetPassword(r)}>Redefinir senha</Button>
                    {r.status !== "blocked" && (
                      <Button size="sm" variant="destructive" onClick={() => update(r.id, { status: "blocked" }, "Usuário bloqueado.")}>Bloquear</Button>
                    )}
                  </div>
                </div>
              );
            })}
          </TabsContent>

          <TabsContent value="relatorios" className="space-y-4">
            <div className="flex items-center justify-between gap-2 rounded-xl border bg-card p-3">
              <Button size="icon" variant="ghost" aria-label="Mês anterior" onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft /></Button>
              <span className="font-semibold">{monthLabel(month)}</span>
              <Button size="icon" variant="ghost" aria-label="Próximo mês" onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight /></Button>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[["Previsto", summary.previsto], ["Recebido no mês", summary.recebido], ["A receber", summary.aReceber], ["Em atraso", summary.atraso]].map(([t, v]) => (
                <div key={String(t)} className="rounded-xl border bg-card p-3">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">{t}</p>
                  <p className="mt-1 text-lg font-bold">{brl(Number(v))}</p>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => void pdf("recebidas")}><FileDown className="size-4" /> Mensalidades recebidas</Button>
              <Button variant="outline" onClick={() => void pdf("previsao")}><FileDown className="size-4" /> Previsão e inadimplência</Button>
              <Button variant="outline" onClick={() => void pdf("raiox")}><FileDown className="size-4" /> Raio-X dos assinantes</Button>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <h2 className="font-semibold">Pagamentos de {monthLabel(month)}</h2>
              {monthPays.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Nenhum pagamento registrado neste mês.</p> : (
                <ul className="mt-2 divide-y">
                  {monthPays.map((p) => (
                    <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 py-2 text-sm">
                      <span className="min-w-0 truncate">{br(p.paid_at)} · {name(p.customer_id)} · {p.ref_month}</span>
                      <span className="font-semibold">{brl(Number(p.amount))}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </main>

      <Dialog open={!!payFor} onOpenChange={(o) => !o && setPayFor(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Confirmar pagamento — {payFor?.full_name || payFor?.email}</DialogTitle></DialogHeader>
          <div className="grid gap-3">
            <div><Label htmlFor="pay-amount">Valor recebido (R$)</Label><Input id="pay-amount" inputMode="decimal" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} /></div>
            <div><Label htmlFor="pay-date">Data do pagamento</Label><Input id="pay-date" type="date" value={payForm.paid_at} onChange={(e) => setPayForm({ ...payForm, paid_at: e.target.value })} /></div>
            <div><Label htmlFor="pay-ref">Mês de referência</Label><Input id="pay-ref" value={payForm.ref} onChange={(e) => setPayForm({ ...payForm, ref: e.target.value })} /></div>
            <div><Label htmlFor="pay-exp">Novo vencimento</Label><Input id="pay-exp" type="date" value={payForm.expires} onChange={(e) => setPayForm({ ...payForm, expires: e.target.value })} /></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setPayFor(null)}>Cancelar</Button><Button onClick={() => void confirmPay()}>Registrar pagamento</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!histFor} onOpenChange={(o) => !o && setHistFor(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Histórico — {histFor?.full_name || histFor?.email}</DialogTitle></DialogHeader>
          {(() => {
            const list = pays.filter((p) => p.customer_id === histFor?.id);
            return list.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum pagamento registrado.</p> : (
              <ul className="max-h-80 divide-y overflow-y-auto">
                {list.map((p) => (
                  <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 py-2 text-sm">
                    <span className="min-w-0">{br(p.paid_at)} · {p.ref_month}<br /><span className="text-muted-foreground">vencimento até {br(p.new_expires_at)}</span></span>
                    <span className="font-semibold">{brl(Number(p.amount))}</span>
                  </li>
                ))}
              </ul>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}

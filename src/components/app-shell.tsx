import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  PieChart, Truck, History, FileText, ReceiptText, HandCoins, Calculator, FileBarChart,
  PlusCircle, MinusCircle, Palette, Boxes, Users, HelpCircle, LogOut, Menu, ShieldCheck, Wallet, KeyRound, PlayCircle,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { signOutToLogin } from "@/lib/sign-out";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { BrandMark } from "@/components/brand";
import { useBrand } from "@/hooks/use-brand";
import { AlterarSenha } from "@/components/alterar-senha";
import { ADMIN_TABS } from "@/lib/admin-menu";

const groups = [
  { label: "Operacional", items: [{ t: "Nova Entrega", i: Truck }, { t: "Histórico", i: History }, { t: "Estoque", i: Boxes }] },
  {
    label: "Financeiro",
    items: [
      { t: "Gerar Faturas", i: FileText }, { t: "Faturas", i: ReceiptText }, { t: "Recebimentos", i: HandCoins },
      { t: "Controle de Caixa", i: Calculator }, { t: "Despesas", i: Wallet }, { t: "Relatórios", i: FileBarChart },
    ],
  },
  {
    label: "Gestão",
    items: [
      { t: "Cadastros", i: PlusCircle }, { t: "Minha Marca", i: Palette },
      { t: "Minha Equipe", i: Users }, { t: "Vídeos de Treinamento", i: PlayCircle }, { t: "Ajuda & Manual", i: HelpCircle },
    ],
  },
];

const fin: Record<string, string> = { "Gerar Faturas": "gerar", Faturas: "faturas", Recebimentos: "recebimentos", "Controle de Caixa": "caixa", Despesas: "despesas" };

const item = "flex w-full items-center gap-4 rounded-xl px-4 py-3 text-base font-medium text-foreground hover:bg-secondary";

function Nav({ isMaster, onNavigate }: { isMaster: boolean; onNavigate?: () => void }) {
  const [pending, setPending] = useState(0);
  const [pw, setPw] = useState(false);
  const inCadastros = useRouterState({ select: (s) => s.location.pathname === "/cadastros" });
  const [cadOpen, setCadOpen] = useState(inCadastros);
  useEffect(() => { if (inCadastros) setCadOpen(true); }, [inCadastros]);
  const inAdmin = useRouterState({ select: (s) => s.location.pathname === "/master" });
  const [adminOpen, setAdminOpen] = useState(inAdmin);
  const [drafts, setDrafts] = useState(0);
  useEffect(() => { if (inAdmin) setAdminOpen(true); }, [inAdmin]);
  useEffect(() => {
    if (!isMaster) return;
    void supabase.from("profiles").select("id", { count: "exact", head: true }).eq("status", "pending")
      .then(({ count }) => setPending(count ?? 0));
    void supabase.from("central_items").select("id", { count: "exact", head: true }).eq("status", "rascunho")
      .then(({ count }) => setDrafts(count ?? 0));
  }, [isMaster]);
  const badge = (n: number) => n > 0 && <span className="rounded-full bg-destructive px-2 text-sm font-bold text-white">{n}</span>;
  return (
    <nav className="flex flex-col gap-1 p-4" onClick={(e) => { if ((e.target as HTMLElement).closest("a")) onNavigate?.(); }}>
      <div className="mb-4 flex items-center gap-3 border-b px-4 pb-4">
        <BrandMark className="size-11 shrink-0" />
        <span className="text-2xl font-bold text-heading">HortaNet</span>
      </div>
      <Link to="/painel" className={`${item} bg-secondary font-semibold text-primary`}>
        <PieChart className="size-5" /> Dashboard
      </Link>
      {groups.map((g) => (
        <div key={g.label} className="mt-4">
          <p className="px-4 pb-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">{g.label}</p>
          {g.items.map((it) => (
            <div key={it.t}>
              {it.t === "Nova Entrega" ? (
                <Link to="/entrega" className={item}><it.i className="size-5 text-muted-foreground" /> {it.t}</Link>
              ) : it.t === "Histórico" ? (
                <Link to="/historico" className={item}><it.i className="size-5 text-muted-foreground" /> {it.t}</Link>
              ) : it.t === "Minha Marca" ? (
                <Link to="/minha-marca" className={item}><it.i className="size-5 text-muted-foreground" /> {it.t}</Link>
              ) : it.t === "Cadastros" ? (
                <>
                  <button type="button" className={item} aria-expanded={cadOpen} aria-controls="menu-cadastros" onClick={() => setCadOpen((o) => !o)}>
                    {cadOpen ? <MinusCircle className="size-5 text-highlight" /> : <it.i className="size-5 text-highlight" />} {it.t}
                  </button>
                  <div id="menu-cadastros" hidden={!cadOpen}>
                  {([["grupos", "Grupos de escolas"], ["categorias", "Categorias de produtos"], ["produtos", "Produto"], ["escolas", "Escola"], ["contratos", "Contrato"]] as const).map(([k, l]) => (
                    <Link key={k} to="/cadastros" search={{ aba: k }} className={`${item} py-2 pl-14 text-sm`}>{l}</Link>
                  ))}
                  </div>
                </>
              ) : it.t === "Estoque" ? (
                <Link to="/estoque" className={item}><it.i className="size-5 text-muted-foreground" /> {it.t}</Link>
              ) : it.t === "Relatórios" ? (
                <Link to="/relatorios" className={item}><it.i className="size-5 text-muted-foreground" /> {it.t}</Link>
              ) : it.t === "Ajuda & Manual" ? (
                <Link to="/ajuda" className={item}><it.i className="size-5 text-muted-foreground" /> {it.t}</Link>
              ) : it.t === "Vídeos de Treinamento" ? (
                <Link to="/aulas" className={item} activeProps={{ className: "bg-secondary text-primary" }}><it.i className="size-5 shrink-0 text-muted-foreground" /> <span className="min-w-0">{it.t}</span></Link>
              ) : it.t === "Minha Equipe" ? (
                <Link to="/equipe" className={item}><it.i className="size-5 text-muted-foreground" /> {it.t}</Link>
              ) : fin[it.t] ? (
                <Link to="/financeiro" search={{ aba: fin[it.t]! }} className={item}><it.i className="size-5 text-muted-foreground" /> {it.t}</Link>
              ) : (
                <button type="button" className={item} onClick={() => toast("Em breve: " + it.t)}>
                  <it.i className="size-5 text-muted-foreground" /> {it.t}
                </button>
              )}
            </div>
          ))}
        </div>
      ))}
      {isMaster && (
        <div className="mt-4">
          <p className="px-4 pb-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">Somente master</p>
          <button type="button" className={item} aria-expanded={adminOpen} aria-controls="menu-administracao" onClick={() => setAdminOpen((o) => !o)}>
            {adminOpen ? <MinusCircle className="size-5 text-highlight" /> : <ShieldCheck className="size-5 text-highlight" />} Administração
            {!adminOpen && badge(pending + drafts)}
          </button>
          <div id="menu-administracao" hidden={!adminOpen}>
            {ADMIN_TABS.map(([k, l]) => (
              <Link key={k} to="/master" search={{ aba: k }} className={`${item} py-2 pl-14 text-sm`} activeProps={{ className: "bg-secondary text-primary" }}>
                {l}{k === "clientes" ? badge(pending) : k === "central" ? badge(drafts) : null}
              </Link>
            ))}
          </div>
        </div>
      )}
      <button type="button" className={`${item} mt-2`} onClick={() => setPw(true)}>
        <KeyRound className="size-5 text-muted-foreground" /> Alterar senha
      </button>
      <AlterarSenha open={pw} onOpenChange={setPw} />
      <button type="button" className="mt-2 flex w-full items-center gap-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-base font-bold text-destructive hover:bg-destructive/20" onClick={() => void signOutToLogin()}>
        <LogOut className="size-5" /> Sair
      </button>
    </nav>
  );
}

export function AppShell({ company, userName, isMaster, children }: {
  company: string; userName: string; isMaster: boolean; children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const { brand, logoUrl } = useBrand();
  return (
    <div className="min-h-screen bg-muted lg:grid lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="hidden border-r bg-card lg:block"><Nav isMaster={isMaster} /></aside>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-[300px] overflow-y-auto p-0 pt-14">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <Nav isMaster={isMaster} onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
      <div className="min-w-0">
        <header className="sticky top-0 z-10 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 bg-card px-4 py-3 shadow-sm">
          <button type="button" aria-label="Abrir menu" className="lg:invisible" onClick={() => setOpen(true)}>
            <Menu className="size-7 text-muted-foreground" />
          </button>
          <div className="flex min-w-0 items-center justify-center gap-2">
            {logoUrl ? <img src={logoUrl} alt="" className="size-8 shrink-0 object-contain" /> : <BrandMark className="size-8 shrink-0" />}
            <span className="truncate text-lg font-bold text-heading">{brand.company_name || company}</span>
          </div>
          <span className="max-w-[8rem] truncate text-sm sm:max-w-none sm:text-base">{userName}</span>
        </header>
        <main className="mx-auto max-w-4xl p-4">{children}</main>
      </div>
    </div>
  );
}

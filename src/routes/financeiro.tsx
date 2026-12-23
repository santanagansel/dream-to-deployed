import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { AppShell } from "@/components/app-shell";
import { Contas } from "@/components/contas";
import { Despesas } from "@/components/despesas";
import { Caixa, Faturas, GerarFaturas, Recebimentos } from "@/components/financeiro";

const tabs = [
  { k: "gerar", l: "Gerar" },
  { k: "faturas", l: "Faturas" },
  { k: "recebimentos", l: "Recebidos" },
  { k: "caixa", l: "Caixa" },
  { k: "despesas", l: "Despesas" },
  { k: "contas", l: "Contas" },
] as const;

export const Route = createFileRoute("/financeiro")({
  validateSearch: (s: Record<string, unknown>): { aba: string; conta?: string | undefined; mes?: string | undefined; pagina?: number | undefined } => ({
    conta: typeof s["conta"] === "string" ? s["conta"] : undefined,
    mes: typeof s["mes"] === "string" ? s["mes"] : undefined,
    pagina: typeof s["pagina"] === "number" && Number.isFinite(s["pagina"]) ? Math.max(0, Math.floor(s["pagina"])) : undefined,
    aba: tabs.some((t) => t.k === s["aba"]) ? (s["aba"] as string) : "gerar",
  }),
  head: () => ({ meta: [
    { title: "Financeiro — HortaNet" },
    { name: "description", content: "Gere faturas das entregas, registre recebimentos e controle o caixa no HortaNet." },
    { property: "og:title", content: "Financeiro — HortaNet" },
    { property: "og:description", content: "Faturas, recebimentos e controle de caixa no HortaNet." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex" },
  ] }),
  component: Page,
});

function Page() {
  const { aba } = Route.useSearch();
  const { session, profile, access, isMaster, loading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (loading) return;
    if (!session) void navigate({ to: "/login" });
    else if (access && access !== "active" && access !== "master") void navigate({ to: "/painel" });
  }, [loading, session, access, navigate]);
  if (loading || !profile) return <div className="p-10 text-muted-foreground">Carregando…</div>;
  return (
    <AppShell company={profile.company || "HortaNet"} userName={profile.full_name || profile.email} isMaster={isMaster}>
      <h1 className="mb-3 text-2xl font-bold text-heading">Financeiro</h1>
      <div className="mb-4 grid grid-cols-3 sm:grid-cols-6 gap-1 rounded-xl bg-card p-1 shadow-sm">
        {tabs.map((t) => (
          <Link key={t.k} to="/financeiro" search={{ aba: t.k }}
            className={`rounded-lg py-2 text-center text-xs font-semibold sm:text-base ${t.k === aba ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
            {t.l}
          </Link>
        ))}
      </div>
      {aba === "gerar" && <GerarFaturas onDone={() => void navigate({ to: "/financeiro", search: { aba: "faturas" } })} />}
      {aba === "faturas" && <Faturas />}
      {aba === "recebimentos" && <Recebimentos />}
      {aba === "caixa" && <Caixa />}
      {aba === "despesas" && <Despesas />}
      {aba === "contas" && <Contas />}
    </AppShell>
  );
}

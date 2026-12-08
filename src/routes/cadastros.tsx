import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { AppShell } from "@/components/app-shell";
import { Cadastro } from "@/components/cadastros";
import { Contratos } from "@/components/contratos";

const tabs = [
  { k: "grupos", t: "groups", l: "Grupos" },
  { k: "categorias", t: "product_categories", l: "Categorias" },
  { k: "produtos", t: "products", l: "Produtos" },
  { k: "escolas", t: "schools", l: "Escolas" },
  { k: "contratos", t: "contracts", l: "Contratos" },
] as const;

export const Route = createFileRoute("/cadastros")({
  validateSearch: (s: Record<string, unknown>) => ({
    aba: tabs.some((t) => t.k === s["aba"]) ? (s["aba"] as string) : "grupos",
  }),
  head: () => ({ meta: [{ title: "Cadastros — HortaNet" }, { name: "description", content: "Gerencie grupos de escolas, categorias de produtos e contratos no HortaNet." }, { property: "og:title", content: "Cadastros — HortaNet" }, { property: "og:description", content: "Seus grupos escolares, categorias, produtos, escolas e contratos no HortaNet." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, { name: "robots", content: "noindex" }] }),
  component: Cadastros,
});

function Cadastros() {
  const { aba } = Route.useSearch();
  const { session, profile, access, isMaster, loading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (loading) return;
    if (!session) void navigate({ to: "/login" });
    else if (access && access !== "active" && access !== "master") void navigate({ to: "/painel" });
  }, [loading, session, access, navigate]);
  if (loading || !profile) return <div className="p-10 text-muted-foreground">Carregando…</div>;
  const cur = tabs.find((t) => t.k === aba) ?? tabs[0];
  return (
    <AppShell company={profile.company || "HortaNet"} userName={profile.full_name || profile.email} isMaster={isMaster}>
      <h1 className="mb-3 text-2xl font-bold text-heading">Cadastros</h1>
      <div className="mb-4 grid grid-cols-3 gap-1 rounded-xl bg-card p-1 shadow-sm sm:grid-cols-5">
        {tabs.map((t) => (
          <Link key={t.k} to="/cadastros" search={{ aba: t.k }}
            className={`rounded-lg py-2 text-center text-sm font-semibold ${t.k === cur.k ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
            {t.l}
          </Link>
        ))}
      </div>
      {cur.t === "contracts" ? <Contratos /> : <Cadastro key={cur.t} table={cur.t} />}
    </AppShell>
  );
}

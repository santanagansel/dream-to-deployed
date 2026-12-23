import { createFileRoute } from "@tanstack/react-router";
import { ProtectedPage } from "@/components/protected-page";
import { Relatorios } from "@/components/relatorios";

export const Route = createFileRoute("/relatorios")({
  validateSearch: (s: Record<string, unknown>): { grupo?: string | undefined; relatorio?: string | undefined; inicio?: string | undefined; fim?: string | undefined; escola?: string | undefined; situacao?: string | undefined; modo?: string | undefined; categoria?: string | undefined; conta?: string | undefined } => {
    const text = (key: string) => typeof s[key] === "string" ? s[key] : undefined;
    return { grupo: text("grupo"), relatorio: text("relatorio"), inicio: text("inicio"), fim: text("fim"), escola: text("escola"), situacao: text("situacao"), modo: text("modo"), categoria: text("categoria"), conta: text("conta") };
  },
  head: () => ({ meta: [
    { title: "Relatórios — HortaNet" },
    { name: "description", content: "Relatórios de contas financeiras, saldos, produtos, escolas, entregas, pagamentos, estoque, despesas e fechamento." },
    { property: "og:title", content: "Relatórios — HortaNet" },
    { property: "og:description", content: "Relatórios de contas financeiras, saldos, produtos, escolas, entregas, pagamentos, estoque, despesas e fechamento." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex" },
  ] }),
  component: () => <ProtectedPage>{() => <Relatorios />}</ProtectedPage>,
});

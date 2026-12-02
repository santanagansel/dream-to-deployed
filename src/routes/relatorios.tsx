import { createFileRoute } from "@tanstack/react-router";
import { ProtectedPage } from "@/components/protected-page";
import { Relatorios } from "@/components/relatorios";

export const Route = createFileRoute("/relatorios")({
  head: () => ({ meta: [
    { title: "Relatórios — HortaNet" },
    { name: "description", content: "Relatórios de produtos, escolas, entregas, consumo, pagamentos, estoque, despesas e fechamento." },
    { property: "og:title", content: "Relatórios — HortaNet" },
    { property: "og:description", content: "Relatórios de produtos, escolas, entregas, consumo, pagamentos, estoque, despesas e fechamento." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex" },
  ] }),
  component: () => <ProtectedPage>{() => <Relatorios />}</ProtectedPage>,
});

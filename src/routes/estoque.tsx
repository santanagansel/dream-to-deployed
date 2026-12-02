import { createFileRoute } from "@tanstack/react-router";
import { ProtectedPage } from "@/components/protected-page";
import { Estoque } from "@/components/estoque";

export const Route = createFileRoute("/estoque")({
  head: () => ({ meta: [
    { title: "Estoque — HortaNet" },
    { name: "description", content: "Controle o estoque dos seus produtos, entradas da colheita e baixas das entregas." },
    { property: "og:title", content: "Estoque — HortaNet" },
    { property: "og:description", content: "Controle o estoque dos seus produtos, entradas da colheita e baixas das entregas." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex" },
  ] }),
  component: () => <ProtectedPage>{() => <Estoque />}</ProtectedPage>,
});

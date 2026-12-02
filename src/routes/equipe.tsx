import { createFileRoute } from "@tanstack/react-router";
import { ProtectedPage } from "@/components/protected-page";
import { Equipe } from "@/components/equipe";

export const Route = createFileRoute("/equipe")({
  head: () => ({ meta: [
    { title: "Minha Equipe — HortaNet" },
    { name: "description", content: "Cadastre funcionários para acessarem os mesmos dados da sua conta." },
    { property: "og:title", content: "Minha Equipe — HortaNet" },
    { property: "og:description", content: "Cadastre funcionários para acessarem os mesmos dados da sua conta." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex" },
  ] }),
  component: () => <ProtectedPage>{(a) => <Equipe {...a} />}</ProtectedPage>,
});

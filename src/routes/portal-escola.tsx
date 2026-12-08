import { createFileRoute } from "@tanstack/react-router";
import { PortalEscola } from "@/components/portal-escola";

export const Route = createFileRoute("/portal-escola")({
  head: () => ({
    meta: [
      { title: "Portal da Escola — HortaNet" },
      { name: "description", content: "Entregas, faturas e saldo de contrato da escola." },
      { property: "og:title", content: "Portal da Escola — HortaNet" },
      { property: "og:description", content: "Entregas, faturas e saldo de contrato da escola." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PortalEscola,
});

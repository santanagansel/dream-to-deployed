import { createFileRoute } from "@tanstack/react-router";
import { PortalEscola } from "@/components/portal-escola";

export const Route = createFileRoute("/portal-escola")({
  head: () => ({
    meta: [
      { title: "Portal da Escola — HortaNet" },
      { name: "description", content: "Entregas, faturas e saldo de contrato da escola." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PortalEscola,
});

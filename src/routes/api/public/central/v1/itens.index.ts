import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/central/v1/itens/")({
  server: { handlers: {
    GET: async ({ request }) => (await import("@/lib/central-api.server")).handleCentralApi(request, { kind: "itens" }),
    POST: async ({ request }) => (await import("@/lib/central-api.server")).handleCentralApi(request, { kind: "itens" }),
  } },
});

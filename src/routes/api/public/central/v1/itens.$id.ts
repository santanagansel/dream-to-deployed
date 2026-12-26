import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/central/v1/itens/$id")({
  server: { handlers: {
    GET: async ({ request, params }) => (await import("@/lib/central-api.server")).handleCentralApi(request, { kind: "item", id: params.id }),
    PATCH: async ({ request, params }) => (await import("@/lib/central-api.server")).handleCentralApi(request, { kind: "item", id: params.id }),
  } },
});

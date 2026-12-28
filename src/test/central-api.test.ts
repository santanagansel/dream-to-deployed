import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CentralRow } from "@/lib/central";

const store = vi.hoisted(() => ({ rows: [] as Record<string, unknown>[], revoked: false, calls: 0 }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { from: (table: string) => {
    let filters: [string, unknown][] = [], insert: Record<string, unknown> | undefined, update: Record<string, unknown> | undefined;
    const result = () => {
      if (table === "central_api_keys") return { data: { id: "key-test", revoked_at: store.revoked ? "2026-01-01" : null }, error: null };
      if (table === "central_api_calls") return { count: store.calls, data: [], error: null };
      const matches = store.rows.filter((r) => filters.every(([k, v]) => r[k] === v));
      if (insert) { const r = { ...insert, id: crypto.randomUUID() }; store.rows.push(r); insert = undefined; return { data: r, error: null }; }
      if (update) matches.forEach((r) => Object.assign(r, update));
      return { data: matches, error: null };
    };
    const chain = {
      select: () => chain, eq: (k: string, v: unknown) => { filters.push([k, v]); return chain; },
      order: () => chain, limit: () => chain, gte: () => chain,
      insert: (r: Record<string, unknown>) => { insert = r; return chain; },
      update: (r: Record<string, unknown>) => { update = r; return chain; },
      single: async () => result(),
      maybeSingle: async () => { const r = result(); return { ...r, data: Array.isArray(r.data) ? r.data[0] ?? null : r.data }; },
      then: (resolve: (v: unknown) => unknown) => Promise.resolve(result()).then(resolve),
    };
    return chain;
  } },
}));
import { handleCentralApi } from "@/lib/central-api.server";
const valid = { titulo: "Chamada Pública PNAE", categoria: "chamadas-editais", resumo: "Compra de alimentos.", fonte_nome: "Prefeitura", fonte_url: "https://prefeitura.gov.br/edital" };
const request = (method: string, body?: unknown, token = "test-key") => new Request("https://example.com/api/public/central/v1/itens", {
  method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), "Content-Type": "application/json" },
  ...(body ? { body: JSON.stringify(body) } : {}),
});
const send = (body: unknown) => handleCentralApi(request("POST", body), { kind: "itens" });
beforeEach(() => { store.rows = []; store.revoked = false; store.calls = 0; });

describe("entrada segura da IA", () => {
  it("recusa chamada sem chave e chave revogada", async () => {
    expect((await handleCentralApi(request("GET", undefined, ""), { kind: "categorias" })).status).toBe(401);
    store.revoked = true;
    expect((await send(valid)).status).toBe(401);
    expect(store.rows).toHaveLength(0);
  });
  it("cria sempre rascunho, mesmo quando a IA pede publicação", async () => {
    const res = await send({ ...valid, status: "publicado" });
    expect(res.status).toBe(201);
    expect((await res.json()).item.status).toBe("rascunho");
  });
  it("não aceita informação sem fonte https", async () => {
    expect((await send({ ...valid, fonte_url: "" })).status).toBe(422);
    expect((await send({ ...valid, fonte_url: "http://prefeitura.gov.br" })).status).toBe(422);
    expect(store.rows).toHaveLength(0);
  });
  it("reenvio com external_id retorna o mesmo item, sem duplicar", async () => {
    const first = await send({ ...valid, external_id: "edital-1" });
    const a = await first.json();
    const repeat = await send({ ...valid, external_id: "edital-1" });
    expect(repeat.status).toBe(200);
    expect(await repeat.json()).toMatchObject({ repetido: true, item: { id: a.item.id } });
    expect(store.rows).toHaveLength(1);
  });
  it("avisa quando a mesma fonte e título já existem", async () => {
    await send(valid);
    expect((await send(valid)).status).toBe(409);
    expect(store.rows).toHaveLength(1);
  });
  it("não permite corrigir item que o master já publicou", async () => {
    const res = await send(valid); const { item } = await res.json() as { item: CentralRow };
    const r = store.rows[0]!; r["status"] = "publicado";
    const patch = await handleCentralApi(request("PATCH", { resumo: "Tentativa de alterar" }), { kind: "item", id: item.id });
    expect(patch.status).toBe(409);
    expect(r["summary"]).toBe("Compra de alimentos.");
  });
  it("corrige rascunho sem aceitar um status de publicação", async () => {
    const res = await send(valid); const { item } = await res.json() as { item: CentralRow };
    const patch = await handleCentralApi(request("PATCH", { resumo: "Resumo corrigido", status: "publicado" }), { kind: "item", id: item.id });
    expect(patch.status).toBe(200);
    expect(await patch.json()).toMatchObject({ item: { resumo: "Resumo corrigido", status: "rascunho" } });
  });
  it("bloqueia envio após o limite de 60 chamadas por minuto", async () => {
    store.calls = 60;
    expect((await send(valid)).status).toBe(429);
    expect(store.rows).toHaveLength(0);
  });
});

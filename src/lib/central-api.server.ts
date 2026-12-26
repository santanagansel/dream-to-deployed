import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { CENTRAL_CATEGORIES, parseCentralInput, sameInformation, slugify, toApiItem, type CentralFields, type CentralRow } from "@/lib/central";

/** Entrada da IA: a chave só cria e edita rascunhos; publicar é sempre do master, no painel. */
const RATE_PER_MINUTE = 60;
const STATUSES = ["rascunho", "publicado", "arquivado"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const json = (status: number, body: unknown, headers?: Record<string, string>) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });
const fail = (status: number, erro: string, mensagem: string, extra?: Record<string, unknown>) => json(status, { erro, mensagem, ...extra });

export async function sha256Hex(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}
export function newToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return "hn_central_" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

const fieldsOf = (r: CentralRow): CentralFields => ({
  title: r.title, category: r.category, summary: r.summary, city: r.city, state: r.state, deadline: r.deadline,
  source_published_on: r.source_published_on, source_name: r.source_name, source_url: r.source_url, checked_at: r.checked_at, featured: r.featured,
});
const row = (r: unknown) => toApiItem(r as CentralRow);

async function freeSlug(title: string) {
  const base = slugify(title);
  const { data } = await supabaseAdmin.from("central_items").select("id").eq("slug", base).maybeSingle();
  return data ? `${base}-${crypto.randomUUID().slice(0, 6)}` : base;
}

async function readBody(request: Request): Promise<{ ok: true; value: unknown } | { ok: false }> {
  const text = await request.text();
  if (text.length > 20_000) return { ok: false };
  try { return { ok: true, value: JSON.parse(text) as unknown }; } catch { return { ok: false }; }
}

type Action = { kind: "categorias" } | { kind: "itens" } | { kind: "item"; id: string };

async function run(request: Request, action: Action): Promise<Response> {
  const method = request.method;
  if (action.kind === "categorias") {
    return json(200, { categorias: CENTRAL_CATEGORIES.map(([slug, nome]) => ({ slug, nome })) });
  }

  if (action.kind === "itens" && method === "GET") {
    const url = new URL(request.url);
    const status = url.searchParams.get("status"), categoria = url.searchParams.get("categoria"), uf = url.searchParams.get("uf");
    if (status && !STATUSES.includes(status)) return fail(422, "campo_invalido", "Use status rascunho, publicado ou arquivado.", { campo: "status" });
    let q = supabaseAdmin.from("central_items").select("*").order("created_at", { ascending: false }).order("id").limit(200);
    if (status) q = q.eq("status", status);
    if (categoria) q = q.eq("category", categoria);
    if (uf) q = q.eq("state", uf.toUpperCase());
    const { data, error } = await q;
    if (error) return fail(500, "erro_interno", "Não foi possível listar os itens.");
    return json(200, { itens: data.map(row) });
  }

  if (action.kind === "itens" && method === "POST") {
    const body = await readBody(request);
    if (!body.ok) return fail(422, "campo_invalido", "O corpo precisa ser um JSON válido.", { campo: "corpo" });
    const parsed = parseCentralInput(body.value, new Date());
    if (!parsed.ok) return fail(422, "campo_invalido", parsed.message, { campo: parsed.field });
    const raw = body.value as Record<string, unknown>;
    const externalId = (typeof raw["external_id"] === "string" ? raw["external_id"].trim() : "") || request.headers.get("idempotency-key")?.trim() || null;
    if (externalId && externalId.length > 200) return fail(422, "campo_invalido", "external_id aceita até 200 caracteres.", { campo: "external_id" });

    if (externalId) {
      const { data: same } = await supabaseAdmin.from("central_items").select("*").eq("external_id", externalId).maybeSingle();
      if (same) return json(200, { item: row(same), repetido: true });
    }
    const { data: sameSource } = await supabaseAdmin.from("central_items").select("*").eq("source_url", parsed.fields.source_url).limit(50);
    const twin = (sameSource ?? []).find((r) => sameInformation(r, parsed.fields));
    if (twin) return fail(409, "duplicado", "Já existe um item com esta fonte e um título parecido.", { item: row(twin) });

    const { data, error } = await supabaseAdmin.from("central_items").insert({
      ...parsed.fields, slug: await freeSlug(parsed.fields.title), status: "rascunho", created_by: "assistente-ia", updated_by: "assistente-ia", external_id: externalId,
    }).select("*").single();
    if (error) {
      if (error.code === "23505" && externalId) {
        const { data: same } = await supabaseAdmin.from("central_items").select("*").eq("external_id", externalId).maybeSingle();
        if (same) return json(200, { item: row(same), repetido: true });
      }
      return fail(500, "erro_interno", "Não foi possível salvar o rascunho.");
    }
    return json(201, { item: row(data) });
  }

  if (action.kind === "item") {
    if (!UUID.test(action.id)) return fail(404, "nao_encontrado", "Item não encontrado.");
    const { data: current } = await supabaseAdmin.from("central_items").select("*").eq("id", action.id).maybeSingle();
    if (!current) return fail(404, "nao_encontrado", "Item não encontrado.");
    if (method === "GET") return json(200, { item: row(current) });
    if (method === "PATCH") {
      if (current.status !== "rascunho") return fail(409, "nao_editavel", "Só rascunhos podem ser editados por esta chave.");
      const body = await readBody(request);
      if (!body.ok) return fail(422, "campo_invalido", "O corpo precisa ser um JSON válido.", { campo: "corpo" });
      const parsed = parseCentralInput(body.value, new Date(), fieldsOf(current as CentralRow));
      if (!parsed.ok) return fail(422, "campo_invalido", parsed.message, { campo: parsed.field });
      // The status filter repeats the check so a publish between read and write is never overwritten.
      const { data, error } = await supabaseAdmin.from("central_items").update({ ...parsed.fields, updated_by: "assistente-ia" })
        .eq("id", action.id).eq("status", "rascunho").select("*").maybeSingle();
      if (error) return fail(500, "erro_interno", "Não foi possível salvar o rascunho.");
      if (!data) return fail(409, "nao_editavel", "Só rascunhos podem ser editados por esta chave.");
      return json(200, { item: row(data) });
    }
  }
  return fail(405, "metodo_nao_permitido", "Método não permitido neste endereço.");
}

/** Confere a chave, aplica o limite por minuto, executa e registra a chamada. */
export async function handleCentralApi(request: Request, action: Action): Promise<Response> {
  const header = request.headers.get("authorization") ?? "";
  const token = /^Bearer\s+(\S+)$/i.exec(header)?.[1];
  if (!token) return fail(401, "nao_autorizado", "Envie a chave no cabeçalho Authorization: Bearer <chave>.");
  const { data: key } = await supabaseAdmin.from("central_api_keys").select("id,revoked_at").eq("key_hash", await sha256Hex(token)).maybeSingle();
  if (!key || key.revoked_at) return fail(401, "nao_autorizado", "Chave inválida ou revogada.");

  const since = new Date(Date.now() - 60_000).toISOString();
  const { count } = await supabaseAdmin.from("central_api_calls").select("id", { count: "exact", head: true }).eq("key_id", key.id).gte("created_at", since);
  let response: Response;
  if ((count ?? 0) >= RATE_PER_MINUTE) response = fail(429, "limite_excedido", `Limite de ${RATE_PER_MINUTE} chamadas por minuto. Tente novamente em instantes.`, undefined);
  else {
    try { response = await run(request, action); }
    catch (error) { console.error("[central-api]", error); response = fail(500, "erro_interno", "Erro inesperado."); }
  }
  await Promise.all([
    supabaseAdmin.from("central_api_calls").insert({ key_id: key.id, method: request.method, path: new URL(request.url).pathname.slice(0, 200), status: response.status }),
    supabaseAdmin.from("central_api_keys").update({ last_used_at: new Date().toISOString() }).eq("id", key.id),
  ]);
  return response;
}

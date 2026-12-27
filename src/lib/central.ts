/** Regras da Central do Produtor, compartilhadas pela página pública, pelo painel e pela entrada da IA. */
export const CENTRAL_CATEGORIES = [
  ["chamadas-editais", "Chamadas e editais"],
  ["credito-programas", "Crédito e programas"],
  ["precos-mercado", "Preços e mercado"],
  ["clima-plantio", "Clima e plantio"],
  ["cursos-eventos", "Cursos e eventos"],
  ["documentos-prazos", "Documentos e prazos"],
] as const;
export type CentralCategory = (typeof CENTRAL_CATEGORIES)[number][0];
export type CentralStatus = "rascunho" | "publicado" | "arquivado";
export const categoryLabel = (slug: string) => CENTRAL_CATEGORIES.find(([s]) => s === slug)?.[1] ?? slug;
const isCategory = (v: string): v is CentralCategory => CENTRAL_CATEGORIES.some(([s]) => s === v);

/** O que o cartão público precisa. */
export type CentralCardItem = {
  id: string; title: string; category: string; summary: string; city: string; state: string;
  deadline: string | null; source_name: string; source_url: string; featured: boolean; published_at: string | null;
};

/** Campos que o master ou a IA informam (a situação nunca vem daqui). */
export type CentralFields = {
  title: string; category: CentralCategory; summary: string; city: string; state: string;
  deadline: string | null; source_published_on: string | null; source_name: string; source_url: string;
  checked_at: string; featured: boolean;
};
export type CentralParse = { ok: true; fields: CentralFields } | { ok: false; field: string; message: string };

const TZ = "America/Cuiaba";
const dayKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** Uma data sem hora vale até o fim do dia em Mato Grosso. */
export function deadlineFromInput(value: string): string | null {
  const text = value.trim();
  const d = new Date(DATE_ONLY.test(text) ? `${text}T23:59:59-04:00` : text);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}
/** Data (AAAA-MM-DD) do prazo no fuso de Mato Grosso, para o campo de data do formulário. */
export const deadlineDay = (iso: string | null) => (iso ? dayKey(new Date(iso)) : "");

export function slugify(title: string) {
  return title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "item";
}
/** Título comparável: sem acento, caixa e pontuação. */
export const normalizeTitle = (title: string) => slugify(title).replace(/-/g, " ");
export const sameInformation = (a: { title: string; source_url: string }, b: { title: string; source_url: string }) =>
  a.source_url.trim() === b.source_url.trim() && normalizeTitle(a.title) === normalizeTitle(b.title);

export function officialUrl(input: unknown): string | null {
  if (typeof input !== "string" || /\s/.test(input.trim())) return null;
  try {
    const url = new URL(input.trim());
    return url.protocol === "https:" && url.hostname.includes(".") ? url.toString() : null;
  } catch { return null; }
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/**
 * Valida os campos enviados (nomes em português, como na API). Com `base`, os campos ausentes mantêm o valor atual.
 * `now` vira a data de conferência quando ela não é informada.
 */
export function parseCentralInput(input: unknown, now: Date, base?: CentralFields): CentralParse {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { ok: false, field: "corpo", message: "Envie um objeto JSON com os campos do item." };
  const raw = input as Record<string, unknown>;
  const has = (k: string) => raw[k] !== undefined;
  const fail = (field: string, message: string): CentralParse => ({ ok: false, field, message });

  const title = has("titulo") ? str(raw["titulo"]) : base?.title ?? "";
  if (title.length < 3 || title.length > 160) return fail("titulo", "Informe o título com 3 a 160 caracteres.");

  const category = has("categoria") ? str(raw["categoria"]) : base?.category ?? "";
  if (!isCategory(category)) return fail("categoria", `Categoria inválida. Use: ${CENTRAL_CATEGORIES.map(([s]) => s).join(", ")}.`);

  const summary = has("resumo") ? str(raw["resumo"]) : base?.summary ?? "";
  if (!summary || summary.length > 240) return fail("resumo", "Informe o resumo com até 240 caracteres.");

  const city = has("municipio") ? str(raw["municipio"]) : base?.city ?? "";
  if (city.length > 80) return fail("municipio", "O município aceita até 80 caracteres.");

  const state = (has("uf") ? str(raw["uf"]) : base?.state ?? "MT").toUpperCase() || "MT";
  if (!/^[A-Z]{2}$/.test(state)) return fail("uf", "Informe a UF com 2 letras, por exemplo MT.");

  let deadline = base?.deadline ?? null;
  if (has("prazo_final")) {
    if (raw["prazo_final"] === null || raw["prazo_final"] === "") deadline = null;
    else {
      deadline = typeof raw["prazo_final"] === "string" ? deadlineFromInput(raw["prazo_final"]) : null;
      if (!deadline) return fail("prazo_final", "Informe o prazo como data (AAAA-MM-DD) ou data e hora ISO.");
    }
  }

  let sourcePublishedOn = base?.source_published_on ?? null;
  if (has("data_publicacao_fonte")) {
    const v = raw["data_publicacao_fonte"];
    if (v === null || v === "") sourcePublishedOn = null;
    else if (typeof v === "string" && DATE_ONLY.test(v.trim()) && !Number.isNaN(new Date(v.trim()).getTime())) sourcePublishedOn = v.trim();
    else return fail("data_publicacao_fonte", "Informe a data da fonte como AAAA-MM-DD.");
  }

  const sourceName = has("fonte_nome") ? str(raw["fonte_nome"]) : base?.source_name ?? "";
  if (!sourceName || sourceName.length > 120) return fail("fonte_nome", "Informe o nome da fonte oficial (até 120 caracteres).");

  const sourceUrl = has("fonte_url") ? officialUrl(raw["fonte_url"]) : base?.source_url ?? null;
  if (!sourceUrl || sourceUrl.length > 500) return fail("fonte_url", "Informe o link da fonte oficial, completo e começando com https://");

  let checkedAt = base?.checked_at ?? now.toISOString();
  if (has("conferido_em") && raw["conferido_em"] !== null && raw["conferido_em"] !== "") {
    const d = typeof raw["conferido_em"] === "string" ? new Date(raw["conferido_em"]) : new Date(NaN);
    if (Number.isNaN(d.getTime())) return fail("conferido_em", "Informe a data de conferência em formato ISO.");
    if (d.getTime() > now.getTime() + 86_400_000) return fail("conferido_em", "A data de conferência não pode estar no futuro.");
    checkedAt = d.toISOString();
  }

  let featured = base?.featured ?? false;
  if (has("destaque")) {
    if (typeof raw["destaque"] !== "boolean") return fail("destaque", "Destaque deve ser verdadeiro ou falso.");
    featured = raw["destaque"];
  }

  return { ok: true, fields: { title, category, summary, city, state, deadline, source_published_on: sourcePublishedOn, source_name: sourceName, source_url: sourceUrl, checked_at: checkedAt, featured } };
}

/** Dias de calendário até o prazo (0 = hoje, negativo = vencido), no fuso de Mato Grosso. */
export function daysLeft(deadline: string, now: Date) {
  const day = (d: Date) => Date.parse(`${dayKey(d)}T00:00:00Z`);
  return Math.round((day(new Date(deadline)) - day(now)) / 86_400_000);
}
export const isExpired = (deadline: string | null, now: Date) => !!deadline && new Date(deadline).getTime() < now.getTime();
export function deadlineLabel(deadline: string, now: Date) {
  if (isExpired(deadline, now)) return "Prazo encerrado";
  const n = daysLeft(deadline, now);
  return n <= 0 ? "Termina hoje" : n === 1 ? "Falta 1 dia" : `Faltam ${n} dias`;
}
export const deadlineDate = (deadline: string) => new Date(deadline).toLocaleDateString("pt-BR", { timeZone: TZ });

/** Só aparece no site o que o master publicou e ainda está no prazo. */
export const isPublic = (item: { status: string; deadline: string | null }, now: Date) => item.status === "publicado" && !isExpired(item.deadline, now);

/** Destaques primeiro; depois prazo mais próximo; sem prazo, o publicado mais recente. */
export function sortPublic<T extends { featured: boolean; deadline: string | null; published_at: string | null }>(items: T[]) {
  return [...items].sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    if (a.deadline && b.deadline) return a.deadline.localeCompare(b.deadline);
    if (a.deadline || b.deadline) return a.deadline ? -1 : 1;
    return (b.published_at ?? "").localeCompare(a.published_at ?? "");
  });
}

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export function filterCentral<T extends CentralCardItem>(items: T[], f: { q?: string | undefined; categoria?: string | undefined; municipio?: string | undefined }) {
  const q = fold(f.q?.trim() ?? "");
  return items.filter((i) =>
    (!f.categoria || i.category === f.categoria) &&
    (!f.municipio || i.city === f.municipio) &&
    (!q || fold(`${i.title} ${i.summary} ${i.city} ${i.source_name}`).includes(q)));
}
export const placeLabel = (i: { city: string; state: string }) => (i.city ? `${i.city} · ${i.state}` : `Todo o estado · ${i.state}`);

/** Formato devolvido pela API (nomes em português, como na especificação). */
export type CentralRow = CentralFields & { id: string; slug: string; status: string; created_by: string; external_id: string | null; created_at: string; updated_at: string; published_at: string | null };
export const toApiItem = (r: CentralRow) => ({
  id: r.id, titulo: r.title, slug: r.slug, categoria: r.category, resumo: r.summary, municipio: r.city, uf: r.state,
  prazo_final: r.deadline, data_publicacao_fonte: r.source_published_on, fonte_nome: r.source_name, fonte_url: r.source_url,
  conferido_em: r.checked_at, status: r.status, destaque: r.featured, criado_por: r.created_by, external_id: r.external_id,
  criado_em: r.created_at, atualizado_em: r.updated_at, publicado_em: r.published_at,
});

/** Texto que o master copia e entrega ao assistente de IA: endereços, campos e regras da entrada. */
export function aiInstructions(origin: string) {
  const base = `${origin}/api/public/central/v1`;
  return [
    "CENTRAL DO PRODUTOR (HortaNet) — instruções de envio",
    "",
    `Endereço base: ${base}`,
    "Autenticação: cabeçalho  Authorization: Bearer <CHAVE>",
    "Formato: JSON (Content-Type: application/json). Limite: 60 chamadas por minuto.",
    "",
    "Endereços:",
    "- GET  /categorias            lista as categorias aceitas",
    "- GET  /itens?status=rascunho lista os itens (filtros opcionais: status, categoria, uf)",
    "- POST /itens                 envia um item novo (sempre entra como rascunho)",
    "- GET  /itens/{id}            consulta um item",
    "- PATCH /itens/{id}           corrige um rascunho (itens publicados não podem ser alterados)",
    "",
    "Campos do item:",
    "- titulo (obrigatório, 3 a 160 caracteres)",
    `- categoria (obrigatório): ${CENTRAL_CATEGORIES.map(([s]) => s).join(", ")}`,
    "- resumo (obrigatório, até 240 caracteres, linguagem simples)",
    "- fonte_nome (obrigatório): órgão ou entidade que publicou",
    "- fonte_url (obrigatório): link https que abre direto o edital ou aviso oficial",
    "- municipio (opcional; vazio = vale para todo o estado)",
    "- uf (opcional, padrão MT)",
    "- prazo_final (opcional): AAAA-MM-DD ou data e hora ISO",
    "- data_publicacao_fonte (opcional): AAAA-MM-DD",
    "- conferido_em (opcional): data e hora ISO em que a fonte foi conferida",
    "- destaque (opcional): true ou false",
    "- external_id (recomendado): identificador único do item; reenviar o mesmo external_id não duplica",
    "",
    "Regras:",
    "- Esta chave nunca publica. Todo envio fica aguardando a aprovação do administrador.",
    "- Sem link da fonte oficial o item é recusado (erro 422 com o campo que falhou).",
    "- Mesmo título com a mesma fonte devolve erro 409 (duplicado) com o item existente.",
    "- Não invente dados: envie somente o que estiver escrito na fonte oficial.",
  ].join("\n");
}

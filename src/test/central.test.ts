import { describe, expect, it } from "vitest";
import { daysLeft, deadlineFromInput, deadlineLabel, filterCentral, isPublic, parseCentralInput, sameInformation, slugify, sortPublic, type CentralCardItem } from "@/lib/central";

const now = new Date("2027-01-10T15:00:00Z"); // 11h em Mato Grosso
const valid = { titulo: "Chamada Pública PNAE 2027", categoria: "chamadas-editais", resumo: "Compra de hortifrúti da agricultura familiar.", fonte_nome: "Prefeitura de Matupá", fonte_url: "https://www.matupa.mt.gov.br/editais/123" };

describe("fonte oficial obrigatória", () => {
  it("recusa item sem link da fonte", () => {
    const { fonte_url: _omit, ...semFonte } = valid;
    expect(parseCentralInput(semFonte, now)).toMatchObject({ ok: false, field: "fonte_url" });
  });
  it("recusa link que não é https", () => {
    expect(parseCentralInput({ ...valid, fonte_url: "http://www.matupa.mt.gov.br/editais/123" }, now)).toMatchObject({ ok: false, field: "fonte_url" });
    expect(parseCentralInput({ ...valid, fonte_url: "matupa.mt.gov.br" }, now)).toMatchObject({ ok: false, field: "fonte_url" });
  });
  it("aceita link https e assume MT e a conferência de agora", () => {
    const r = parseCentralInput(valid, now);
    expect(r).toMatchObject({ ok: true, fields: { state: "MT", city: "", deadline: null, checked_at: now.toISOString(), source_url: valid.fonte_url } });
  });
});

describe("campos do item", () => {
  it("diz qual campo está errado", () => {
    expect(parseCentralInput({ ...valid, categoria: "noticias" }, now)).toMatchObject({ ok: false, field: "categoria" });
    expect(parseCentralInput({ ...valid, resumo: "x".repeat(241) }, now)).toMatchObject({ ok: false, field: "resumo" });
    expect(parseCentralInput({ ...valid, titulo: "x".repeat(161) }, now)).toMatchObject({ ok: false, field: "titulo" });
    expect(parseCentralInput({ ...valid, uf: "Mato Grosso" }, now)).toMatchObject({ ok: false, field: "uf" });
    expect(parseCentralInput({ ...valid, prazo_final: "amanhã" }, now)).toMatchObject({ ok: false, field: "prazo_final" });
  });
  it("ignora a situação enviada: quem envia não escolhe publicar", () => {
    const r = parseCentralInput({ ...valid, status: "publicado" }, now);
    expect(r.ok && "status" in r.fields).toBe(false);
  });
  it("na edição mantém o que não foi enviado", () => {
    const first = parseCentralInput({ ...valid, municipio: "Matupá" }, now);
    if (!first.ok) throw new Error("esperava item válido");
    expect(parseCentralInput({ resumo: "Novo resumo." }, now, first.fields)).toMatchObject({ ok: true, fields: { summary: "Novo resumo.", city: "Matupá", title: valid.titulo } });
  });
});

describe("prazo", () => {
  it("data sem hora vale até o fim do dia em Mato Grosso", () => {
    expect(deadlineFromInput("2027-01-15")).toBe("2027-01-16T03:59:59.000Z");
  });
  it("conta os dias restantes", () => {
    expect(daysLeft("2027-01-16T03:59:59.000Z", now)).toBe(5);
    expect(deadlineLabel("2027-01-16T03:59:59.000Z", now)).toBe("Faltam 5 dias");
    expect(deadlineLabel(deadlineFromInput("2027-01-11")!, now)).toBe("Falta 1 dia");
    expect(deadlineLabel(deadlineFromInput("2027-01-10")!, now)).toBe("Termina hoje");
    expect(deadlineLabel(deadlineFromInput("2027-01-09")!, now)).toBe("Prazo encerrado");
  });
});

describe("o que aparece no site", () => {
  it("só publicado e dentro do prazo", () => {
    expect(isPublic({ status: "publicado", deadline: null }, now)).toBe(true);
    expect(isPublic({ status: "publicado", deadline: deadlineFromInput("2027-01-10") }, now)).toBe(true);
    expect(isPublic({ status: "publicado", deadline: deadlineFromInput("2027-01-09") }, now)).toBe(false);
    expect(isPublic({ status: "rascunho", deadline: null }, now)).toBe(false);
    expect(isPublic({ status: "arquivado", deadline: null }, now)).toBe(false);
  });
  const item = (id: string, o: Partial<CentralCardItem>): CentralCardItem => ({ id, title: id, category: "chamadas-editais", summary: "", city: "", state: "MT", deadline: null, source_name: "", source_url: "https://a.gov.br", featured: false, published_at: null, ...o });
  it("ordena por destaque, prazo mais próximo e publicação mais recente", () => {
    const list = [
      item("sem-prazo-antigo", { published_at: "2027-01-01T00:00:00Z" }),
      item("prazo-longe", { deadline: "2027-03-01T00:00:00Z" }),
      item("sem-prazo-novo", { published_at: "2027-01-05T00:00:00Z" }),
      item("prazo-perto", { deadline: "2027-01-12T00:00:00Z" }),
      item("destaque", { featured: true }),
    ];
    expect(sortPublic(list).map((i) => i.id)).toEqual(["destaque", "prazo-perto", "prazo-longe", "sem-prazo-novo", "sem-prazo-antigo"]);
  });
  it("filtra por texto sem acento, categoria e município", () => {
    const list = [item("a", { title: "Chamada de Matupá", city: "Matupá" }), item("b", { title: "Pronaf", category: "credito-programas", city: "Sinop" })];
    expect(filterCentral(list, { q: "matupa" }).map((i) => i.id)).toEqual(["a"]);
    expect(filterCentral(list, { categoria: "credito-programas" }).map((i) => i.id)).toEqual(["b"]);
    expect(filterCentral(list, { municipio: "Sinop", q: "chamada" })).toEqual([]);
  });
});

describe("duplicidade", () => {
  it("mesma fonte e título parecido é a mesma informação", () => {
    const a = { title: "Chamada Pública PNAE 2027", source_url: "https://x.gov.br/1" };
    expect(sameInformation(a, { title: "chamada publica  pnae – 2027", source_url: "https://x.gov.br/1" })).toBe(true);
    expect(sameInformation(a, { title: "Chamada Pública PNAE 2027", source_url: "https://x.gov.br/2" })).toBe(false);
    expect(sameInformation(a, { title: "Resultado da Chamada", source_url: "https://x.gov.br/1" })).toBe(false);
  });
  it("gera endereço legível a partir do título", () => {
    expect(slugify("Chamada Pública nº 01/2027 — Matupá")).toBe("chamada-publica-n-01-2027-matupa");
  });
});

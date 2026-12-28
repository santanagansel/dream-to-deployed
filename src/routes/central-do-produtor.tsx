import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Search, Sprout, MessageCircle } from "lucide-react";
import { Brand } from "@/components/brand";
import { CentralCard } from "@/components/central-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { CENTRAL_CATEGORIES } from "@/lib/central";
import { waLink } from "@/lib/whatsapp";
import { listCentralItems } from "@/lib/central.functions";

type Search = { q?: string; categoria?: string; municipio?: string; page?: number };
const text = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 80) : "");


export const Route = createFileRoute("/central-do-produtor")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const q = text(s["q"]), categoria = text(s["categoria"]), municipio = text(s["municipio"]);
    const page = Math.max(1, Math.floor(Number(s["page"]) || 1));
    return { ...(q ? { q } : {}), ...(categoria ? { categoria } : {}), ...(municipio ? { municipio } : {}), ...(page > 1 ? { page } : {}) };
  },
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => listCentralItems({ data: deps }),
  head: () => ({ meta: [
    { title: "Central do Produtor — editais, crédito e prazos da Agricultura Familiar | HortaNet" },
    { name: "description", content: "Chamadas públicas do PNAE, editais, crédito, cursos e prazos para produtores da Agricultura Familiar em Mato Grosso, sempre com o link da fonte oficial." },
    { property: "og:title", content: "Central do Produtor — HortaNet" },
    { property: "og:description", content: "Editais, chamadas públicas, crédito, cursos e prazos para a Agricultura Familiar em Mato Grosso, com link da fonte oficial." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Central,
  errorComponent: CentralError,
  notFoundComponent: () => <Shell><p className="py-16 text-center text-muted-foreground">Página não encontrada.</p></Shell>,
});

function Shell({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  return (
    <div className="hortanet-site min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <Link to="/" aria-label="HortaNet — início"><Brand /></Link>
          <Button asChild variant="highlight" className="h-10 px-4"><Link to={session ? "/painel" : "/login"}>{session ? "Meu painel" : "Entrar no sistema"}<ArrowRight /></Link></Button>
        </div>
      </header>
      <main>{children}</main>
      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-3 px-5 py-7 sm:flex-row sm:items-center sm:px-8">
          <p className="text-xs text-muted-foreground">HortaNet · Do plantio à entrega, tudo sob controle.</p>
          <div className="flex flex-wrap gap-3"><Button asChild variant="link" className="justify-start px-0"><Link to="/">Conhecer o HortaNet<ArrowRight /></Link></Button><Button asChild variant="outline"><a href={waLink("65993301170", "Olá! Conheci a Central do Produtor e gostaria de saber mais sobre o HortaNet.") ?? "#"} target="_blank" rel="noopener noreferrer"><MessageCircle />WhatsApp comercial</a></Button></div>
        </div>
      </footer>
    </div>
  );
}

function CentralError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <Shell>
      <div role="alert" className="mx-auto max-w-xl px-5 py-16 text-center">
        <p className="text-lg font-semibold text-heading">Não foi possível carregar as informações.</p>
        <Button className="mt-4" variant="outline" onClick={() => { void router.invalidate(); reset(); }}>Tentar novamente</Button>
      </div>
    </Shell>
  );
}

function Central() {
  const data = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const router = useRouter();
  const [q, setQ] = useState(search.q ?? "");
  useEffect(() => { setQ(search.q ?? ""); }, [search.q]);

  const now = new Date(data.now);
  const shown = data.items;
  const filtered = !!(search.q || search.categoria || search.municipio);
  const go = (patch: Search) => void navigate({
    to: ".", replace: true, resetScroll: false,
    search: (prev) => {
      const next = { ...prev, ...patch };
      return { ...(next.q ? { q: next.q } : {}), ...(next.categoria ? { categoria: next.categoria } : {}), ...(next.municipio ? { municipio: next.municipio } : {}), ...(patch.page && patch.page > 1 ? { page: patch.page } : {}) };
    },
  });
  const chip = (active: boolean) => `rounded-full border px-4 py-2 text-sm font-medium ${active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:bg-secondary"}`;

  return (
    <Shell>
      <section className="border-b border-border bg-secondary">
        <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
          <p className="flex items-center gap-2 text-sm font-semibold uppercase text-highlight"><Sprout className="size-4" />Agricultura Familiar · Mato Grosso</p>
          <h1 className="mt-3 text-4xl font-bold leading-tight text-heading sm:text-5xl">Central do Produtor</h1>
          <p className="mt-4 max-w-2xl leading-relaxed text-muted-foreground">Chamadas públicas, editais, crédito, cursos e prazos importantes para quem produz e entrega na merenda escolar. Cada informação traz o link da fonte oficial para você conferir.</p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_16rem]">
          <div>
            <Label htmlFor="central-busca">Buscar</Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input id="central-busca" type="search" className="pl-9" placeholder="Edital, município, programa…" value={q} maxLength={80}
                onChange={(e) => { setQ(e.target.value); go({ q: e.target.value.trim() }); }} />
            </div>
          </div>
          <div>
            <Label htmlFor="central-municipio">Município</Label>
            <Input id="central-municipio" placeholder="Todos os municípios" defaultValue={search.municipio ?? ""} key={search.municipio ?? ""}
              onBlur={(e) => go({ municipio: e.target.value.trim() })}
              onKeyDown={(e) => { if (e.key === "Enter") go({ municipio: e.currentTarget.value.trim() }); }} />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Categorias">
          <button type="button" className={chip(!search.categoria)} aria-pressed={!search.categoria} onClick={() => go({ categoria: "" })}>Todas</button>
          {CENTRAL_CATEGORIES.map(([slug, name]) => (
            <button key={slug} type="button" className={chip(search.categoria === slug)} aria-pressed={search.categoria === slug} onClick={() => go({ categoria: slug })}>{name}</button>
          ))}
        </div>

        {data.error ? (
          <div role="alert" className="mt-10 rounded-2xl border border-border bg-card p-8 text-center">
            <p className="font-semibold text-heading">Não foi possível carregar as informações agora.</p>
            <Button className="mt-4" variant="outline" onClick={() => void router.invalidate()}>Tentar novamente</Button>
          </div>
        ) : shown.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-border bg-card p-8 text-center">
            <p className="font-semibold text-heading">{filtered ? "Nenhuma informação encontrada com esses filtros." : "Ainda não há informações publicadas."}</p>
            <p className="mt-2 text-sm text-muted-foreground">{filtered ? "Tente outra palavra ou limpe os filtros." : "Volte em breve: novas chamadas e prazos aparecem aqui assim que são conferidos."}</p>
            {filtered && <Button className="mt-4" variant="outline" onClick={() => go({ q: "", categoria: "", municipio: "" })}>Limpar filtros</Button>}
          </div>
        ) : (
          <>
            <p className="mt-6 text-sm text-muted-foreground" aria-live="polite">{shown.length === 1 ? "1 informação" : `${shown.length} informações`}</p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((item) => <CentralCard key={item.id} item={item} now={now} />)}
            </div>
          </>
        )}
        {((search.page ?? 1) > 1 || data.hasMore) && <div className="mt-6 flex items-center justify-between gap-3"><Button variant="outline" disabled={(search.page ?? 1) <= 1} onClick={() => go({ page: (search.page ?? 1) - 1 })}>Anterior</Button><span className="text-sm text-muted-foreground">Página {search.page ?? 1}</span><Button variant="outline" disabled={!data.hasMore} onClick={() => go({ page: (search.page ?? 1) + 1 })}>Próxima</Button></div>}
        <p className="mt-10 border-t border-border pt-5 text-xs leading-relaxed text-muted-foreground">Os textos são resumos preparados pelo HortaNet. Antes de tomar qualquer decisão, confira as regras e os prazos no documento da fonte oficial. Informações com prazo encerrado saem da lista automaticamente.</p>
      </section>
    </Shell>
  );
}

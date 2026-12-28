import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Archive, Bot, Check, Copy, ExternalLink, KeyRound, Pencil, Plus, RotateCcw, Save, Star, Trash2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import {
  CENTRAL_CATEGORIES, aiInstructions, categoryLabel, deadlineDate, deadlineDay, deadlineFromInput, deadlineLabel, isExpired, officialUrl,
  parseCentralInput, placeLabel, slugify, type CentralFields, type CentralStatus,
} from "@/lib/central";
import { CentralCard } from "@/components/central-card";
import { createCentralKey } from "@/lib/central.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type Item = Tables<"central_items">;
type Key = Pick<Tables<"central_api_keys">, "id" | "label" | "key_prefix" | "created_at" | "last_used_at" | "revoked_at">;
type Form = { id?: string; titulo: string; categoria: string; resumo: string; municipio: string; uf: string; prazo_final: string; data_publicacao_fonte: string; fonte_nome: string; fonte_url: string; destaque: boolean };
type Confirm = { title: string; text: string; action: string; run: () => Promise<void> };

const FILTERS: [CentralStatus, string][] = [["rascunho", "Aguardando aprovação"], ["publicado", "Publicados"], ["arquivado", "Arquivados"]];
const emptyForm: Form = { titulo: "", categoria: CENTRAL_CATEGORIES[0][0], resumo: "", municipio: "", uf: "MT", prazo_final: "", data_publicacao_fonte: "", fonte_nome: "", fonte_url: "", destaque: false };
const fieldsOf = (r: Item): CentralFields => ({
  title: r.title, category: r.category as CentralFields["category"], summary: r.summary, city: r.city, state: r.state, deadline: r.deadline,
  source_published_on: r.source_published_on, source_name: r.source_name, source_url: r.source_url, checked_at: r.checked_at, featured: r.featured,
});
const dateTime = (iso: string) => new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

/** Central do Produtor no painel do master: revisar o que a IA enviou, publicar, arquivar e gerar a chave da IA. */
export function CentralAdmin() {
  const [page, setPage] = useState(0);
  const items = useQuery({
    queryKey: ["central-admin-items", page], staleTime: 0,
    queryFn: async () => {
      const { data, error } = await supabase.from("central_items").select("*").order("created_at", { ascending: false }).order("id").range(page * 50, page * 50 + 50);
      if (error) throw error;
      return data;
    },
  });
  const keys = useQuery({
    queryKey: ["central-admin-keys"], staleTime: 0,
    queryFn: async (): Promise<Key[]> => {
      const { data, error } = await supabase.from("central_api_keys").select("id,label,key_prefix,created_at,last_used_at,revoked_at").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const createKey = useServerFn(createCentralKey);
  const [status, setStatus] = useState<CentralStatus>("rascunho");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("todas");
  const [form, setForm] = useState<Form | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [keyLabel, setKeyLabel] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [origin, setOrigin] = useState("");
  useEffect(() => { setOrigin(window.location.origin); }, []);

  const now = new Date();
  const all = (items.data ?? []).slice(0, 50);
  const count = (s: CentralStatus) => all.filter((i) => i.status === s).length;
  const shown = all.filter((i) => i.status === status && (category === "todas" || i.category === category) && `${i.title} ${i.summary} ${i.city}`.toLocaleLowerCase("pt-BR").includes(search.trim().toLocaleLowerCase("pt-BR")));

  async function patch(item: Item, values: Partial<Pick<Item, "status" | "featured">>, done: string) {
    setBusy(true);
    const { error } = await supabase.from("central_items").update({ ...values, updated_by: "admin" }).eq("id", item.id);
    if (error) toast.error("Não foi possível salvar a alteração.");
    else { toast.success(done); await items.refetch(); }
    setBusy(false);
  }
  function publish(item: Item) {
    if (!officialUrl(item.source_url)) { toast.error("Sem link da fonte oficial (https) não é possível publicar. Edite o item."); return; }
    if (isExpired(item.deadline, now)) { toast.error("O prazo deste item já encerrou. Corrija o prazo antes de publicar."); return; }
    void patch(item, { status: "publicado" }, "Publicado. Já aparece na Central do Produtor.");
  }
  async function save() {
    if (!form || busy) return;
    const current = form.id ? all.find((i) => i.id === form.id) : undefined;
    const parsed = parseCentralInput({ ...form, prazo_final: form.prazo_final || null, data_publicacao_fonte: form.data_publicacao_fonte || null }, new Date(), current ? fieldsOf(current) : undefined);
    if (!parsed.ok) { toast.error(parsed.message); return; }
    setBusy(true);
    const { error } = current
      ? await supabase.from("central_items").update({ ...parsed.fields, updated_by: "admin" }).eq("id", current.id)
      : await supabase.from("central_items").insert({ ...parsed.fields, slug: `${slugify(parsed.fields.title)}-${crypto.randomUUID().slice(0, 6)}`, status: "rascunho" });
    if (error) toast.error("Não foi possível salvar a informação.");
    else {
      toast.success(current ? "Informação salva." : "Rascunho criado. Revise e publique quando quiser.");
      setForm(null);
      if (!current) setStatus("rascunho");
      await items.refetch();
    }
    setBusy(false);
  }
  async function runConfirm() {
    if (!confirm) return;
    setBusy(true);
    try { await confirm.run(); setConfirm(null); } finally { setBusy(false); }
  }
  async function remove(item: Item) {
    const { error } = await supabase.from("central_items").delete().eq("id", item.id);
    if (error) toast.error("Não foi possível excluir a informação.");
    else { toast.success("Informação excluída."); await items.refetch(); }
  }
  async function revoke(key: Key) {
    const { error } = await supabase.from("central_api_keys").update({ revoked_at: new Date().toISOString() }).eq("id", key.id);
    if (error) toast.error("Não foi possível desativar a chave.");
    else { toast.success("Chave desativada. A IA não consegue mais enviar com ela."); await keys.refetch(); }
  }
  async function generate() {
    if (keyLabel === null || busy) return;
    if (!keyLabel.trim()) { toast.error("Dê um nome para a chave, por exemplo “Assistente de pesquisa”."); return; }
    setBusy(true);
    try {
      const res = await createKey({ data: { label: keyLabel.trim() } });
      if (res.ok) { setKeyLabel(null); setToken(res.token); await keys.refetch(); }
      else toast.error(res.error);
    } catch { toast.error("Não foi possível gerar a chave."); }
    setBusy(false);
  }
  async function copy(text: string, done: string) {
    try { await navigator.clipboard.writeText(text); toast.success(done); }
    catch { toast.error("Não foi possível copiar. Selecione o texto e copie manualmente."); }
  }
  const edit = (i: Item) => setForm({
    id: i.id, titulo: i.title, categoria: i.category, resumo: i.summary, municipio: i.city, uf: i.state, prazo_final: deadlineDay(i.deadline),
    data_publicacao_fonte: i.source_published_on ?? "", fonte_nome: i.source_name, fonte_url: i.source_url, destaque: i.featured,
  });

  return (
    <div className="space-y-4 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Central do Produtor</h2>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline"><a href="/central-do-produtor" target="_blank" rel="noopener noreferrer"><ExternalLink />Ver página pública</a></Button>
          <Button onClick={() => setForm(emptyForm)}><Plus />Nova informação</Button>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">A IA só envia rascunhos. Nada aparece no site antes de você apertar <strong>Publicar</strong>.</p>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Situação">
        {FILTERS.map(([k, l]) => (
          <Button key={k} size="sm" variant={status === k ? "default" : "outline"} aria-pressed={status === k} onClick={() => setStatus(k)}>{l} ({count(k)})</Button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div><Label htmlFor="ca-busca">Buscar informação</Label><Input id="ca-busca" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Título ou município" /></div>
        <div><Label htmlFor="ca-categoria">Filtrar categoria</Label><Select value={category} onValueChange={setCategory}><SelectTrigger id="ca-categoria"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todas">Todas as categorias</SelectItem>{CENTRAL_CATEGORIES.map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent></Select></div>
      </div>
      {items.isPending && <p>Carregando informações…</p>}
      {items.error && <div role="alert"><p className="text-destructive">Não foi possível carregar as informações.</p><Button variant="outline" onClick={() => void items.refetch()}>Tentar novamente</Button></div>}
      {!items.isPending && !items.error && shown.length === 0 && (
        <p className="rounded-xl border bg-card p-4 text-muted-foreground">
          {status === "rascunho" ? "Nenhuma informação aguardando aprovação." : status === "publicado" ? "Nenhuma informação publicada." : "Nenhuma informação arquivada."}
        </p>
      )}
      {shown.map((i) => {
        const expired = isExpired(i.deadline, now);
        return (
          <article key={i.id} className="space-y-3 rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{categoryLabel(i.category)}</Badge>
              {i.created_by === "assistente-ia" ? <Badge variant="outline" className="gap-1"><Bot className="size-3" />Enviado pela IA</Badge> : <Badge variant="outline">Criado por você</Badge>}
              {i.featured && <Badge variant="outline" className="gap-1 border-highlight/50 text-highlight"><Star className="size-3" />Destaque</Badge>}
              {expired && <Badge variant="destructive">Prazo encerrado</Badge>}
            </div>
            <div className="min-w-0">
              <h3 className="break-words font-semibold">{i.title}</h3>
              <p className="text-sm text-muted-foreground">
                {placeLabel(i)}{i.deadline ? ` · Prazo: ${deadlineDate(i.deadline)} (${deadlineLabel(i.deadline, now)})` : " · Sem prazo"}
              </p>
              <p className="mt-2 break-words text-sm">{i.summary}</p>
              <p className="mt-2 break-words text-xs text-muted-foreground">Fonte: {i.source_name} · Conferido em {dateTime(i.checked_at)}{i.published_at ? ` · Publicado em ${dateTime(i.published_at)}` : ""}</p>
              <a href={i.source_url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex max-w-full items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline">
                <ExternalLink className="size-4 shrink-0" /><span className="truncate">Abrir fonte oficial</span>
              </a>
            </div>
            <div className="flex flex-wrap gap-2">
              {i.status === "rascunho" && <Button size="sm" disabled={busy} onClick={() => publish(i)}><Check />Publicar</Button>}
              {i.status === "rascunho" && <Button size="sm" variant="outline" disabled={busy} onClick={() => void patch(i, { status: "arquivado" }, "Recusado. A informação foi para Arquivados.")}><X />Recusar</Button>}
              {i.status === "publicado" && <Button size="sm" variant="outline" disabled={busy} onClick={() => void patch(i, { status: "arquivado" }, "Retirado do site.")}><Archive />Tirar do site</Button>}
              {i.status === "arquivado" && <Button size="sm" variant="outline" disabled={busy} onClick={() => void patch(i, { status: "rascunho" }, "Voltou para Aguardando aprovação.")}><RotateCcw />Voltar para revisão</Button>}
              <Button size="sm" variant="outline" disabled={busy} onClick={() => edit(i)}><Pencil />Editar</Button>
              {i.status !== "arquivado" && <Button size="sm" variant="outline" disabled={busy} onClick={() => void patch(i, { featured: !i.featured }, i.featured ? "Destaque removido." : "Marcado como destaque.")}><Star />{i.featured ? "Tirar destaque" : "Destacar"}</Button>}
              {i.status === "arquivado" && <Button size="sm" variant="destructive" disabled={busy} onClick={() => setConfirm({ title: "Excluir informação?", text: `${i.title}. Esta ação não pode ser desfeita.`, action: "Excluir", run: () => remove(i) })}><Trash2 />Excluir</Button>}
            </div>
          </article>
        );
      })}

      {(page > 0 || (items.data?.length ?? 0) > 50) && <div className="flex items-center justify-between gap-3"><Button variant="outline" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Anteriores</Button><span className="text-sm text-muted-foreground">Página {page + 1} · filtros aplicados aos itens desta página</span><Button variant="outline" disabled={(items.data?.length ?? 0) <= 50} onClick={() => setPage((p) => p + 1)}>Próximas</Button></div>}
      <section className="space-y-3 rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 font-semibold"><KeyRound className="size-4 text-primary" />Acesso da IA</h3>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" disabled={!origin} onClick={() => void copy(aiInstructions(origin), "Instruções copiadas. Cole no assistente de IA.")}><Copy />Copiar instruções para a IA</Button>
            <Button size="sm" onClick={() => setKeyLabel("")}><Plus />Gerar chave</Button>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">Entregue à IA a chave e as instruções. Com a chave ela só consegue enviar e corrigir rascunhos; publicar é sempre com você.</p>
        {origin && <p className="break-all rounded-lg bg-muted px-3 py-2 font-mono text-xs">{origin}/api/public/central/v1/itens</p>}
        {keys.isPending && <p className="text-sm">Carregando chaves…</p>}
        {keys.error && <div role="alert"><p className="text-sm text-destructive">Não foi possível carregar as chaves.</p><Button size="sm" variant="outline" onClick={() => void keys.refetch()}>Tentar novamente</Button></div>}
        {keys.data?.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma chave gerada.</p>}
        <ul className="divide-y">
          {keys.data?.map((k) => (
            <li key={k.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 font-medium"><span className="truncate">{k.label}</span><Badge variant={k.revoked_at ? "secondary" : "default"}>{k.revoked_at ? "Desativada" : "Ativa"}</Badge></div>
                <p className="truncate text-xs text-muted-foreground">{k.key_prefix}… · criada em {dateTime(k.created_at)} · {k.last_used_at ? `último uso ${dateTime(k.last_used_at)}` : "nunca usada"}</p>
              </div>
              {!k.revoked_at && <Button size="sm" variant="outline" disabled={busy} onClick={() => setConfirm({ title: "Desativar chave?", text: `${k.label}. A IA deixa de conseguir enviar informações com esta chave na mesma hora.`, action: "Desativar chave", run: () => revoke(k) })}>Desativar</Button>}
            </li>
          ))}
        </ul>
      </section>

      <Dialog open={!!form} onOpenChange={(open) => { if (!open && !busy) setForm(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{form?.id ? "Editar informação" : "Nova informação"}</DialogTitle></DialogHeader>
          {form && (
            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void save(); }}>
              <div><Label htmlFor="ci-titulo">Título</Label><Input id="ci-titulo" maxLength={160} disabled={busy} value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} required /></div>
              <div>
                <Label htmlFor="ci-categoria">Categoria</Label>
                <Select value={form.categoria} onValueChange={(v) => setForm({ ...form, categoria: v })} disabled={busy}>
                  <SelectTrigger id="ci-categoria"><SelectValue /></SelectTrigger>
                  <SelectContent>{CENTRAL_CATEGORIES.map(([s, n]) => <SelectItem key={s} value={s}>{n}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="ci-resumo">Resumo ({form.resumo.length}/240)</Label>
                <Textarea id="ci-resumo" maxLength={240} disabled={busy} value={form.resumo} onChange={(e) => setForm({ ...form, resumo: e.target.value })} required />
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)_5rem] gap-3">
                <div><Label htmlFor="ci-municipio">Município (vazio = todo o estado)</Label><Input id="ci-municipio" maxLength={80} disabled={busy} value={form.municipio} onChange={(e) => setForm({ ...form, municipio: e.target.value })} /></div>
                <div><Label htmlFor="ci-uf">UF</Label><Input id="ci-uf" maxLength={2} disabled={busy} value={form.uf} onChange={(e) => setForm({ ...form, uf: e.target.value.toUpperCase() })} /></div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div><Label htmlFor="ci-prazo">Prazo final (opcional)</Label><Input id="ci-prazo" type="date" disabled={busy} value={form.prazo_final} onChange={(e) => setForm({ ...form, prazo_final: e.target.value })} /></div>
                <div><Label htmlFor="ci-pub">Publicado na fonte em (opcional)</Label><Input id="ci-pub" type="date" disabled={busy} value={form.data_publicacao_fonte} onChange={(e) => setForm({ ...form, data_publicacao_fonte: e.target.value })} /></div>
              </div>
              <div><Label htmlFor="ci-fonte">Nome da fonte oficial</Label><Input id="ci-fonte" maxLength={120} placeholder="Ex.: Prefeitura de Cuiabá" disabled={busy} value={form.fonte_nome} onChange={(e) => setForm({ ...form, fonte_nome: e.target.value })} required /></div>
              <div><Label htmlFor="ci-url">Link da fonte oficial</Label><Input id="ci-url" inputMode="url" maxLength={500} placeholder="https://…" disabled={busy} value={form.fonte_url} onChange={(e) => setForm({ ...form, fonte_url: e.target.value })} required /></div>
              <div className="flex items-center gap-3"><Switch id="ci-destaque" checked={form.destaque} disabled={busy} onCheckedChange={(v) => setForm({ ...form, destaque: v })} /><Label htmlFor="ci-destaque">Mostrar como destaque (aparece primeiro)</Label></div>
              <details className="rounded-xl border p-3">
                <summary className="cursor-pointer font-medium text-primary">Prévia do cartão</summary>
                <div className="mt-3"><CentralCard item={{ id: form.id ?? "previa", title: form.titulo || "Título da informação", category: form.categoria, summary: form.resumo, city: form.municipio, state: form.uf || "MT", deadline: form.prazo_final ? deadlineFromInput(form.prazo_final) : null, source_name: form.fonte_nome || "Fonte oficial", source_url: officialUrl(form.fonte_url) ?? "https://www.hortanet.com.br", featured: form.destaque, published_at: null }} now={now} /></div>
              </details>
              <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={() => setForm(null)}>Cancelar</Button><Button type="submit" disabled={busy}><Save />{busy ? "Salvando…" : "Salvar"}</Button></DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!confirm} onOpenChange={(open) => { if (!open && !busy) setConfirm(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>{confirm?.title}</DialogTitle></DialogHeader>
          <p className="break-words">{confirm?.text}</p>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setConfirm(null)}>Cancelar</Button><Button variant="destructive" disabled={busy} onClick={() => void runConfirm()}>{confirm?.action}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={keyLabel !== null} onOpenChange={(open) => { if (!open && !busy) setKeyLabel(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Gerar chave da IA</DialogTitle></DialogHeader>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void generate(); }}>
            <div><Label htmlFor="ck-label">Nome da chave</Label><Input id="ck-label" maxLength={60} placeholder="Ex.: Assistente de pesquisa" disabled={busy} value={keyLabel ?? ""} onChange={(e) => setKeyLabel(e.target.value)} /></div>
            <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={() => setKeyLabel(null)}>Cancelar</Button><Button type="submit" disabled={busy}>{busy ? "Gerando…" : "Gerar chave"}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!token} onOpenChange={(open) => { if (!open) setToken(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Chave gerada</DialogTitle></DialogHeader>
          <p className="text-sm">Copie agora e guarde em local seguro. Por segurança, <strong>ela não será mostrada de novo</strong>.</p>
          <p data-testid="central-token" className="break-all rounded-lg bg-muted px-3 py-2 font-mono text-xs">{token}</p>
          <DialogFooter><Button variant="outline" onClick={() => setToken(null)}>Fechar</Button><Button onClick={() => token && void copy(token, "Chave copiada.")}><Copy />Copiar chave</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

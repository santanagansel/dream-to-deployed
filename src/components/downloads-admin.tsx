import { useState } from "react";
import { toast } from "sonner";
import { ExternalLink, Eye, EyeOff, Pencil, Plus, Save, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAppDownloads } from "@/hooks/use-app-downloads";
import { downloadLink, type AppLink } from "@/lib/app-downloads";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type Form = { id?: string; title: string; version: string; description: string; url: string };
export function DownloadsAdmin() {
  const { data = [], isPending, error, refetch } = useAppDownloads();
  const [form, setForm] = useState<Form | null>(null);
  const [remove, setRemove] = useState<AppLink | null>(null);
  const [busy, setBusy] = useState(false);
  async function save() {
    if (!form || busy) return;
    if (!form.title.trim()) { toast.error("Informe o nome do aplicativo."); return; }
    setBusy(true);
    try {
      const fields = { title: form.title.trim(), version: form.version.trim(), description: form.description.trim(), url: downloadLink(form.url) };
      const { error: saveError } = form.id
        ? await supabase.from("app_links").update(fields).eq("id", form.id)
        : await supabase.from("app_links").insert(fields);
      if (saveError) throw new Error("Não foi possível salvar o aplicativo.");
      setForm(null);
      toast.success("Aplicativo salvo."); await refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível salvar o aplicativo.");
    } finally { setBusy(false); }
  }
  async function toggle(app: AppLink) {
    setBusy(true);
    const { error: e } = await supabase.from("app_links").update({ active: !app.active }).eq("id", app.id);
    if (e) toast.error("Não foi possível alterar a disponibilidade.");
    else { toast.success(app.active ? "Aplicativo ocultado." : "Aplicativo disponível."); await refetch(); }
    setBusy(false);
  }
  async function deleteApp() {
    if (!remove) return;
    setBusy(true);
    const { error: e } = await supabase.from("app_links").delete().eq("id", remove.id);
    if (e) toast.error("Não foi possível excluir o aplicativo.");
    else { toast.success("Aplicativo excluído."); setRemove(null); await refetch(); }
    setBusy(false);
  }
  return <div className="space-y-4 pt-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Downloads e aplicativos</h2><Button onClick={() => setForm({ title: "", version: "", description: "", url: "" })}><Plus />Adicionar aplicativo</Button></div>
    <p className="text-sm text-muted-foreground">Envie o arquivo para o Google Drive, compartilhe como “Qualquer pessoa com o link” e cole o link aqui.</p>
    {isPending && <p>Carregando aplicativos…</p>}
    {error && <div role="alert"><p className="text-destructive">Não foi possível carregar os aplicativos.</p><Button variant="outline" onClick={() => void refetch()}>Tentar novamente</Button></div>}
    {!isPending && !error && data.length === 0 && <p className="text-muted-foreground">Nenhum aplicativo cadastrado.</p>}
    {data.map((app) => <article key={app.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4">
      <div className="min-w-0 flex-1"><h3 className="break-words font-semibold">{app.title}</h3><p className="text-sm text-muted-foreground">{app.version || "Sem versão"} · {new Date(app.created_at).toLocaleDateString("pt-BR")}</p><p className="truncate text-xs text-muted-foreground">{app.url}</p><Badge variant={app.active ? "default" : "secondary"}>{app.active ? "Disponível" : "Oculto"}</Badge></div>
      <div className="flex gap-1">
        <Button asChild size="icon" variant="ghost" title="Abrir link"><a href={app.url} target="_blank" rel="noopener noreferrer" aria-label={`Abrir link de ${app.title}`}><ExternalLink /></a></Button>
        <Button size="icon" variant="ghost" title="Editar aplicativo" aria-label={`Editar ${app.title}`} disabled={busy} onClick={() => setForm({ id: app.id, title: app.title, version: app.version, description: app.description, url: app.url })}><Pencil /></Button>
        <Button size="icon" variant="ghost" title={app.active ? "Ocultar aplicativo" : "Disponibilizar aplicativo"} aria-label={app.active ? `Ocultar ${app.title}` : `Disponibilizar ${app.title}`} disabled={busy} onClick={() => void toggle(app)}>{app.active ? <EyeOff /> : <Eye />}</Button>
        <Button size="icon" variant="ghost" title="Excluir aplicativo" aria-label={`Excluir ${app.title}`} disabled={busy} onClick={() => setRemove(app)}><Trash2 className="text-destructive" /></Button>
      </div>
    </article>)}
    <Dialog open={!!form} onOpenChange={(open) => { if (!open && !busy) setForm(null); }}><DialogContent><DialogHeader><DialogTitle>{form?.id ? "Editar aplicativo" : "Adicionar aplicativo"}</DialogTitle></DialogHeader>
      {form && <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <div><Label htmlFor="apk-title">Nome do aplicativo</Label><Input id="apk-title" maxLength={120} disabled={busy} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></div>
        <div><Label htmlFor="apk-version">Versão</Label><Input id="apk-version" maxLength={40} disabled={busy} value={form.version} onChange={(e) => setForm({ ...form, version: e.target.value })} /></div>
        <div><Label htmlFor="apk-url">Link do arquivo (Google Drive)</Label><Input id="apk-url" inputMode="url" maxLength={2000} placeholder="https://drive.google.com/…" disabled={busy} value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} required /></div>
        <div><Label htmlFor="apk-description">Instruções ou novidades</Label><Textarea id="apk-description" maxLength={4000} disabled={busy} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={() => setForm(null)}>Cancelar</Button><Button type="submit" disabled={busy}><Save />{busy ? "Salvando…" : "Salvar aplicativo"}</Button></DialogFooter>
      </form>}
    </DialogContent></Dialog>
    <Dialog open={!!remove} onOpenChange={(open) => { if (!open && !busy) setRemove(null); }}><DialogContent><DialogHeader><DialogTitle>Excluir aplicativo?</DialogTitle></DialogHeader><p className="break-words">{remove?.title}{remove?.version ? ` — ${remove.version}` : ""}. Ele deixará de aparecer para os usuários; o arquivo no Google Drive não é apagado.</p><DialogFooter><Button variant="outline" disabled={busy} onClick={() => setRemove(null)}>Cancelar</Button><Button variant="destructive" disabled={busy} onClick={() => void deleteApp()}>Excluir aplicativo</Button></DialogFooter></DialogContent></Dialog>
  </div>;
}

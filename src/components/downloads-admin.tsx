import { useState } from "react";
import { toast } from "sonner";
import { Eye, EyeOff, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAppDownloads } from "@/hooks/use-app-downloads";
import { apkSize, validateApk, type AppDownload } from "@/lib/app-downloads";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type Form = { id?: string; title: string; version: string; description: string };
export function DownloadsAdmin() {
  const { data = [], isPending, error, refetch } = useAppDownloads();
  const [form, setForm] = useState<Form | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [remove, setRemove] = useState<AppDownload | null>(null);
  const [busy, setBusy] = useState(false);
  async function save() {
    if (!form || busy) return;
    if (!form.title.trim()) { toast.error("Informe o nome do aplicativo."); return; }
    if (!form.id && !file) { toast.error("Selecione o APK."); return; }
    setBusy(true);
    let uploaded: string | null = null;
    try {
      const fields = { title: form.title.trim(), version: form.version.trim(), description: form.description.trim() };
      if (form.id) {
        const { error: updateError } = await supabase.from("app_downloads").update(fields).eq("id", form.id);
        if (updateError) throw updateError;
      } else if (file) {
        validateApk(file.name, file.size, new Uint8Array(await file.arrayBuffer()));
        const path = `${crypto.randomUUID()}.apk`;
        const { error: uploadError } = await supabase.storage.from("downloads").upload(path, file, { contentType: "application/vnd.android.package-archive", upsert: false });
        if (uploadError) throw uploadError;
        uploaded = path;
        const { error: insertError } = await supabase.from("app_downloads").insert({ ...fields, file_path: path, file_name: file.name, file_size: file.size });
        if (insertError) throw insertError;
      }
      uploaded = null;
      setForm(null); setFile(null);
      toast.success("Aplicativo salvo."); await refetch();
    } catch (err) {
      if (uploaded) {
        const { error: cleanupError } = await supabase.storage.from("downloads").remove([uploaded]);
        if (cleanupError) toast.error("O arquivo foi enviado, mas não foi publicado; entre em contato com o suporte.");
      }
      toast.error(err instanceof Error ? err.message : "Não foi possível salvar o aplicativo.");
    } finally { setBusy(false); }
  }
  async function toggle(app: AppDownload) {
    setBusy(true);
    const { error: e } = await supabase.from("app_downloads").update({ active: !app.active }).eq("id", app.id);
    if (e) toast.error("Não foi possível alterar a disponibilidade.");
    else { toast.success(app.active ? "Versão ocultada." : "Versão disponível."); await refetch(); }
    setBusy(false);
  }
  async function deleteApp() {
    if (!remove) return;
    setBusy(true);
    // Remove the listing first: a storage failure must never leave a visible broken link.
    const { error: e } = await supabase.from("app_downloads").delete().eq("id", remove.id);
    if (e) toast.error("Não foi possível excluir a versão.");
    else {
      const { error: storageError } = await supabase.storage.from("downloads").remove([remove.file_path]);
      toast[storageError ? "error" : "success"](storageError ? "Versão removida da lista; não foi possível limpar o arquivo armazenado." : "Versão excluída.");
      setRemove(null); await refetch();
    }
    setBusy(false);
  }
  return <div className="space-y-4 pt-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Downloads e aplicativos</h2><Button onClick={() => { setFile(null); setForm({ title: "", version: "", description: "" }); }}><Plus />Enviar APK</Button></div>
    {isPending && <p>Carregando aplicativos…</p>}
    {error && <div role="alert"><p className="text-destructive">Não foi possível carregar os aplicativos.</p><Button variant="outline" onClick={() => void refetch()}>Tentar novamente</Button></div>}
    {!isPending && !error && data.length === 0 && <p className="text-muted-foreground">Nenhum APK cadastrado.</p>}
    {data.map((app) => <article key={app.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4">
      <div className="min-w-0 flex-1"><h3 className="break-words font-semibold">{app.title}</h3><p className="text-sm text-muted-foreground">{app.version || "Sem versão"} · {apkSize(app.file_size)} · {new Date(app.created_at).toLocaleDateString("pt-BR")}</p><Badge variant={app.active ? "default" : "secondary"}>{app.active ? "Disponível" : "Oculto"}</Badge></div>
      <div className="flex gap-1">
        <Button size="icon" variant="ghost" title="Editar aplicativo" aria-label={`Editar ${app.title}`} disabled={busy} onClick={() => { setFile(null); setForm({ id: app.id, title: app.title, version: app.version, description: app.description }); }}><Pencil /></Button>
        <Button size="icon" variant="ghost" title={app.active ? "Ocultar versão" : "Disponibilizar versão"} aria-label={app.active ? `Ocultar ${app.title}` : `Disponibilizar ${app.title}`} disabled={busy} onClick={() => void toggle(app)}>{app.active ? <EyeOff /> : <Eye />}</Button>
        <Button size="icon" variant="ghost" title="Excluir versão" aria-label={`Excluir ${app.title}`} disabled={busy} onClick={() => setRemove(app)}><Trash2 className="text-destructive" /></Button>
      </div>
    </article>)}
    <Dialog open={!!form} onOpenChange={(open) => { if (!open && !busy) { setForm(null); setFile(null); } }}><DialogContent><DialogHeader><DialogTitle>{form?.id ? "Editar aplicativo" : "Enviar aplicativo Android"}</DialogTitle></DialogHeader>
      {form && <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <div><Label htmlFor="apk-title">Nome do aplicativo</Label><Input id="apk-title" maxLength={120} disabled={busy} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></div>
        <div><Label htmlFor="apk-version">Versão</Label><Input id="apk-version" maxLength={40} disabled={busy} value={form.version} onChange={(e) => setForm({ ...form, version: e.target.value })} /></div>
        <div><Label htmlFor="apk-description">Instruções ou novidades</Label><Textarea id="apk-description" maxLength={4000} disabled={busy} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        {!form.id && <div><Label htmlFor="apk-file">Arquivo APK (até 50 MB)</Label><Input id="apk-file" type="file" accept=".apk,application/vnd.android.package-archive" disabled={busy} onChange={(e) => setFile(e.target.files?.[0] ?? null)} required className="h-auto py-2" /></div>}
        <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={() => setForm(null)}>Cancelar</Button><Button type="submit" disabled={busy}><Upload />{busy ? "Salvando…" : "Salvar aplicativo"}</Button></DialogFooter>
      </form>}
    </DialogContent></Dialog>
    <Dialog open={!!remove} onOpenChange={(open) => { if (!open && !busy) setRemove(null); }}><DialogContent><DialogHeader><DialogTitle>Excluir versão?</DialogTitle></DialogHeader><p className="break-words">{remove?.title} — {remove?.version}. Esta versão deixará de estar disponível para download.</p><DialogFooter><Button variant="outline" disabled={busy} onClick={() => setRemove(null)}>Cancelar</Button><Button variant="destructive" disabled={busy} onClick={() => void deleteApp()}>Excluir versão</Button></DialogFooter></DialogContent></Dialog>
  </div>;
}

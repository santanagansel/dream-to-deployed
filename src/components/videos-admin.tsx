import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { FileDown, Pencil, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { VideoPlayer } from "@/components/aulas";
import { groupVideos, VIDEO_CATEGORIES, videoEmbed, videoOrientation, type TutorialVideo, type VideoOrientation } from "@/lib/videos";
import { deliverFile } from "@/lib/invoice-pdf";
import { buildApresentacaoPdf } from "@/lib/apresentacao-pdf";

type Form = Omit<TutorialVideo, "id" | "orientation"> & { id?: string; orientation: VideoOrientation };
const empty: Form = { title: "", description: "", category: VIDEO_CATEGORIES[0], url: "", duration: "", sort_order: 0, active: true, orientation: "horizontal" };

export function VideosAdmin() {
  const [list, setList] = useState<TutorialVideo[]>([]);
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const { data, error } = await supabase.from("tutorial_videos").select("*");
    if (error) toast.error("Não foi possível carregar os vídeos.");
    setList((data ?? []) as TutorialVideo[]);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const save = async () => {
    if (!form) return;
    if (!form.title.trim()) { toast.error("Informe o título."); return; }
    if (!videoEmbed(form.url)) { toast.error("Link inválido. Use YouTube, Vimeo ou arquivo .mp4."); return; }
    setBusy(true);
    const { id, ...row } = form;
    const { error } = id ? await supabase.from("tutorial_videos").update(row).eq("id", id) : await supabase.from("tutorial_videos").insert(row);
    setBusy(false);
    if (error) { toast.error("Não foi possível salvar o vídeo."); return; }
    toast.success("Vídeo salvo."); setForm(null); void load();
  };
  const remove = async (v: TutorialVideo) => {
    if (!confirm(`Excluir o vídeo "${v.title}"?`)) return;
    const { error } = await supabase.from("tutorial_videos").delete().eq("id", v.id);
    if (error) { toast.error("Não foi possível excluir."); return; }
    toast.success("Vídeo excluído."); void load();
  };
  const apresentacao = async () => {
    setBusy(true);
    try { await deliverFile(await buildApresentacaoPdf(), "Apresentacao-HortaNet.pdf"); } catch { toast.error("Não foi possível gerar o PDF."); }
    setBusy(false);
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-2 rounded-xl border bg-card p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <div className="min-w-0">
          <p className="font-semibold">Apresentação do sistema</p>
          <p className="text-sm text-muted-foreground">PDF com capa, módulos, vantagens e contato para enviar a novos clientes.</p>
        </div>
        <Button variant="highlight" disabled={busy} onClick={apresentacao}><FileDown /> Baixar apresentação</Button>
      </div>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Vídeos de treinamento ({list.length})</h2>
        <Button onClick={() => setForm({ ...empty, sort_order: list.length + 1 })}><Plus /> Novo vídeo</Button>
      </div>
      {list.length === 0 && <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">Nenhum vídeo ainda. Suba o vídeo no YouTube (pode ser “Não listado”) e cole o link aqui.</p>}
      {groupVideos(list).map(([cat, vids]) => (
        <div key={cat} className="rounded-xl border bg-card p-3">
          <h3 className="mb-2 text-sm font-semibold uppercase text-muted-foreground">{cat}</h3>
          {vids.map((v) => (
            <div key={v.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-t py-2 first:border-t-0">
              <div className="min-w-0">
                <p className="truncate font-medium">
                  {v.sort_order}. {v.title}{" "}
                  {videoOrientation(v.orientation) === "vertical" && <Badge variant="outline">Vertical</Badge>}{" "}
                  {!v.active && <Badge variant="secondary">Oculto</Badge>}
                </p>
                <p className="truncate text-xs text-muted-foreground">{v.duration} {v.url}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button size="icon" variant="ghost" aria-label="Editar vídeo" onClick={() => setForm({ ...v, orientation: videoOrientation(v.orientation) })}><Pencil /></Button>
                <Button size="icon" variant="ghost" aria-label="Excluir vídeo" onClick={() => remove(v)}><Trash2 className="text-destructive" /></Button>
              </div>
            </div>
          ))}
        </div>
      ))}
      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{form?.id ? "Editar vídeo" : "Novo vídeo"}</DialogTitle></DialogHeader>
          {form && (
            <div className="space-y-3">
              <div><Label htmlFor="v-title">Título</Label><Input id="v-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
              <div><Label htmlFor="v-url">Link do vídeo</Label><Input id="v-url" placeholder="https://youtu.be/..." value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} /></div>
              <div><Label htmlFor="v-ori">Formato do vídeo</Label>
                <select id="v-ori" className="h-10 w-full rounded-md border bg-background px-3" value={form.orientation} onChange={(e) => setForm({ ...form, orientation: videoOrientation(e.target.value) })}>
                  <option value="horizontal">Horizontal (16:9 — Computador)</option>
                  <option value="vertical">Vertical (9:16 — Celular)</option>
                </select></div>
              {videoEmbed(form.url) && <VideoPlayer url={form.url} title={form.title} orientation={form.orientation} />}
              <div><Label htmlFor="v-cat">Módulo</Label>
                <select id="v-cat" className="h-10 w-full rounded-md border bg-background px-3" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {VIDEO_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select></div>
              <div><Label htmlFor="v-desc">Descrição</Label><Input id="v-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-2">
                <div><Label htmlFor="v-dur">Duração</Label><Input id="v-dur" placeholder="2:30" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} /></div>
                <div><Label htmlFor="v-ord">Ordem</Label><Input id="v-ord" type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) || 0 })} /></div>
              </div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Visível para os usuários</label>
            </div>
          )}
          <DialogFooter><Button disabled={busy} onClick={save}>Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

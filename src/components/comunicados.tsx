import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Info, Megaphone, Pencil, Plus, Trash2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ANNOUNCEMENT_KINDS, kindLabel, type Announcement } from "@/lib/announcements";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const STYLE: Record<string, { box: string; icon: typeof Info; tone: string }> = {
  aviso: { box: "border-highlight/40 bg-highlight/10", icon: AlertTriangle, tone: "text-highlight" },
  novidade: { box: "border-primary/30 bg-primary/10", icon: Megaphone, tone: "text-primary" },
  geral: { box: "bg-card", icon: Info, tone: "text-muted-foreground" },
};
const styleOf = (k: string) => STYLE[k] ?? STYLE["geral"]!;
const SEEN = "hortanet-comunicados-lidos";

/** Comunicados ativos do master no topo do painel; o usuário só lê e pode fechar. */
export function Comunicados() {
  const [list, setList] = useState<Announcement[]>([]);
  const [seen, setSeen] = useState<string[]>([]);
  useEffect(() => {
    try { setSeen(JSON.parse(localStorage.getItem(SEEN) ?? "[]") as string[]); } catch { /* sem leitura salva */ }
    void supabase.from("announcements").select("*").eq("active", true).order("created_at", { ascending: false })
      .then(({ data }) => setList(data ?? []));
  }, []);
  const close = (id: string) => {
    const next = [...seen, id]; setSeen(next);
    try { localStorage.setItem(SEEN, JSON.stringify(next.slice(-50))); } catch { /* fecha só nesta visita */ }
  };
  const shown = list.filter((a) => !seen.includes(a.id));
  if (shown.length === 0) return null;
  return (
    <div className="mb-4 space-y-2">
      {shown.map((a) => {
        const s = styleOf(a.kind);
        return (
          <div key={a.id} role="status" className={`grid grid-cols-[auto_minmax(0,1fr)_auto] gap-3 rounded-xl border p-4 ${s.box}`}>
            <s.icon className={`size-6 shrink-0 ${s.tone}`} />
            <div className="min-w-0">
              <p className="font-semibold text-heading">{a.title}</p>
              {a.message && <p className="mt-1 whitespace-pre-line break-words text-sm text-muted-foreground">{a.message}</p>}
            </div>
            <Button size="icon" variant="ghost" className="-mr-2 -mt-2 shrink-0" aria-label={`Fechar comunicado ${a.title}`} onClick={() => close(a.id)}><X /></Button>
          </div>
        );
      })}
    </div>
  );
}

type Form = { id?: string; title: string; message: string; kind: string; active: boolean };
const empty: Form = { title: "", message: "", kind: "aviso", active: true };

/** Master: cria, edita, ativa/desativa e exclui os comunicados enviados a todos os usuários. */
export function ComunicadosAdmin() {
  const [list, setList] = useState<Announcement[]>([]);
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const { data, error } = await supabase.from("announcements").select("*").order("created_at", { ascending: false });
    if (error) toast.error("Não foi possível carregar os comunicados.");
    setList(data ?? []);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const save = async () => {
    if (!form) return;
    if (!form.title.trim()) { toast.error("Informe o título."); return; }
    setBusy(true);
    const row = { title: form.title.trim(), message: form.message.trim(), kind: form.kind, active: form.active };
    const { error } = form.id ? await supabase.from("announcements").update(row).eq("id", form.id) : await supabase.from("announcements").insert(row);
    setBusy(false);
    if (error) { toast.error("Não foi possível salvar o comunicado."); return; }
    toast.success(form.active ? "Comunicado publicado para os usuários." : "Comunicado salvo (desativado)."); setForm(null); void load();
  };
  const toggle = async (a: Announcement) => {
    const { error } = await supabase.from("announcements").update({ active: !a.active }).eq("id", a.id);
    if (error) { toast.error("Não foi possível alterar o comunicado."); return; }
    toast.success(a.active ? "Comunicado desativado." : "Comunicado ativado."); void load();
  };
  const remove = async (a: Announcement) => {
    if (!confirm(`Excluir o comunicado "${a.title}"?`)) return;
    const { error } = await supabase.from("announcements").delete().eq("id", a.id);
    if (error) { toast.error("Não foi possível excluir."); return; }
    toast.success("Comunicado excluído."); void load();
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <div className="min-w-0">
          <h2 className="text-lg font-bold">Comunicados ({list.length})</h2>
          <p className="text-sm text-muted-foreground">Os comunicados ativos aparecem no topo do painel de todos os usuários.</p>
        </div>
        <Button className="shrink-0" onClick={() => setForm(empty)}><Plus /> Novo comunicado</Button>
      </div>
      {list.length === 0 && <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">Nenhum comunicado ainda. Crie um para avisar sobre manutenção, novidades ou promoções.</p>}
      {list.map((a) => (
        <div key={a.id} className="space-y-2 rounded-xl border bg-card p-4">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
            <div className="min-w-0">
              <p className="font-semibold">{a.title}</p>
              <p className="text-xs text-muted-foreground">{kindLabel(a.kind)} · {new Date(a.created_at).toLocaleDateString("pt-BR")}</p>
            </div>
            <Badge variant={a.active ? "default" : "secondary"} className="shrink-0">{a.active ? "Ativo" : "Desativado"}</Badge>
          </div>
          {a.message && <p className="whitespace-pre-line break-words text-sm text-muted-foreground">{a.message}</p>}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant={a.active ? "outline" : "highlight"} onClick={() => void toggle(a)}>{a.active ? "Desativar" : "Ativar"}</Button>
            <Button size="sm" variant="outline" onClick={() => setForm(a)}><Pencil /> Editar</Button>
            <Button size="sm" variant="ghost" aria-label={`Excluir comunicado ${a.title}`} onClick={() => void remove(a)}><Trash2 className="text-destructive" /> Excluir</Button>
          </div>
        </div>
      ))}
      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{form?.id ? "Editar comunicado" : "Novo comunicado"}</DialogTitle></DialogHeader>
          {form && (
            <div className="space-y-3">
              <div><Label htmlFor="c-title">Título</Label><Input id="c-title" maxLength={120} placeholder="Manutenção programada" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
              <div><Label htmlFor="c-kind">Tipo</Label>
                <select id="c-kind" className="h-10 w-full rounded-md border bg-background px-3" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
                  {ANNOUNCEMENT_KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select></div>
              <div><Label htmlFor="c-msg">Mensagem</Label>
                <textarea id="c-msg" rows={5} maxLength={1000} className="w-full rounded-md border bg-background px-3 py-2 text-sm" placeholder="Escreva o aviso que os usuários vão ler." value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Ativo (visível para os usuários)</label>
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setForm(null)}>Cancelar</Button><Button disabled={busy} onClick={() => void save()}>Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { addTeamMember, removeTeamMember } from "@/lib/team.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

type Member = { member_id: string; profiles: { full_name: string; email: string } | null };
const card = "rounded-2xl bg-card p-4 shadow-sm";

export function Equipe({ isMember }: { isMember: boolean }) {
  const add = useServerFn(addTeamMember);
  const del = useServerFn(removeTeamMember);
  const [rows, setRows] = useState<Member[] | null>(null);
  const [form, setForm] = useState<{ name: string; email: string; password: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState<Member | null>(null);
  const load = useCallback(async () => {
    const { data: u } = await supabase.auth.getUser();
    const { data } = await supabase.from("team_members").select("member_id, profiles!team_members_member_id_fkey(full_name, email)").eq("owner_id", u.user?.id ?? "");
    setRows((data ?? []) as Member[]);
  }, []);
  useEffect(() => { if (!isMember) void load(); }, [load, isMember]);

  if (isMember) return <p className={card}>Somente o dono da conta gerencia a equipe.</p>;

  async function save() {
    if (!form) return;
    if (!form.name.trim() || !form.email.trim() || form.password.length < 6) { toast.error("Preencha nome, e-mail e senha (mínimo 6 caracteres)."); return; }
    setSaving(true);
    try {
      const r = await add({ data: form });
      if (!r.ok) { toast.error(r.error); return; }
      toast.success("Funcionário cadastrado! Ele já pode entrar com esse e-mail e senha.");
      setForm(null); void load();
    } catch { toast.error("Não foi possível cadastrar."); } finally { setSaving(false); }
  }
  async function remove() {
    if (!removing) return;
    try {
      const r = await del({ data: { memberId: removing.member_id } });
      if (r.ok) toast.success("Acesso removido."); else toast.error(r.error);
    } catch { toast.error("Não foi possível remover."); }
    setRemoving(null); void load();
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h1 className="text-2xl font-bold text-heading">Minha Equipe</h1>
        <Button onClick={() => setForm({ name: "", email: "", password: "" })}><UserPlus className="size-5" /> Adicionar</Button>
      </div>
      <p className="text-sm text-muted-foreground">Cadastre seus funcionários para que eles acessem os mesmos dados que você.</p>
      {rows?.length === 0 && <p className={`${card} text-center text-muted-foreground`}>Nenhum funcionário cadastrado.</p>}
      {rows?.map((m) => (
        <div key={m.member_id} className={`${card} grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3`}>
          <div className="min-w-0"><p className="truncate font-bold">{m.profiles?.full_name || "—"}</p><p className="truncate text-sm text-muted-foreground">{m.profiles?.email}</p></div>
          <button type="button" aria-label="Remover funcionário" className="text-destructive" onClick={() => setRemoving(m)}><Trash2 className="size-5" /></button>
        </div>
      ))}
      <Dialog open={!!form} onOpenChange={(o) => { if (!o) setForm(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Novo funcionário</DialogTitle></DialogHeader>
          {form && <div className="space-y-3">
            <div><Label>Nome</Label><Input aria-label="Nome" className="h-12" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><Label>E-mail</Label><Input aria-label="E-mail" type="email" className="h-12" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div><Label>Senha</Label><Input aria-label="Senha" type="password" className="h-12" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          </div>}
          <DialogFooter><Button className="h-12 w-full font-bold uppercase" disabled={saving} onClick={() => void save()}>Cadastrar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <AlertDialog open={!!removing} onOpenChange={(o) => { if (!o) setRemoving(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Remover funcionário?</AlertDialogTitle>
            <AlertDialogDescription>{removing?.profiles?.full_name} perde o acesso. Os lançamentos feitos por ele continuam na sua conta.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={() => void remove()}>Remover</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

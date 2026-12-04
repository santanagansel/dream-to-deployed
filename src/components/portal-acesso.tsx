import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { createSchoolAccess, removeSchoolAccess, resetSchoolPassword } from "@/lib/school-portal.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

export function PortalAcesso({ school, onClose }: { school: { id: string; name: string } | null; onClose: () => void }) {
  const [email, setEmail] = useState<string | null>(null);
  const [form, setForm] = useState({ email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const create = useServerFn(createSchoolAccess);
  const reset = useServerFn(resetSchoolPassword);
  const remove = useServerFn(removeSchoolAccess);

  const load = useCallback(async () => {
    if (!school) return;
    const { data } = await supabase.from("school_accounts").select("email").eq("school_id", school.id).maybeSingle();
    setEmail(data?.email ?? null);
  }, [school]);
  useEffect(() => { setForm({ email: "", password: "" }); setEmail(null); void load(); }, [load]);

  async function run(fn: () => Promise<{ ok: boolean; error?: string }>, msg: string) {
    setBusy(true);
    try {
      const r = await fn();
      if (!r.ok) toast.error(r.error ?? "Não foi possível concluir."); else { toast.success(msg); setForm({ email: "", password: "" }); void load(); }
    } catch (e) { toast.error(e instanceof Error && e.message ? e.message : "Não foi possível concluir."); } finally { setBusy(false); }
  }

  const sid = school?.id ?? "";
  return (
    <Dialog open={!!school} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-md">
        <DialogTitle>Portal da Escola</DialogTitle>
        <DialogDescription>{school?.name} — a escola entra em /login e vê só as próprias entregas, faturas e saldo do contrato.</DialogDescription>
        {email ? (
          <div className="space-y-3">
            <p className="rounded-lg bg-muted p-3 text-sm">Login da escola: <b className="break-all">{email}</b></p>
            <label className="grid gap-1 text-sm font-medium">Nova senha
              <Input type="text" value={form.password} minLength={6} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="mínimo 6 caracteres" />
            </label>
            <div className="flex flex-wrap gap-2">
              <Button disabled={busy || form.password.length < 6} onClick={() => void run(() => reset({ data: { schoolId: sid, password: form.password } }), "Senha trocada.")}>Trocar senha</Button>
              <Button variant="outline" className="text-destructive" disabled={busy} onClick={() => void run(() => remove({ data: { schoolId: sid } }), "Acesso removido.")}>Remover acesso</Button>
            </div>
          </div>
        ) : (
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void run(() => create({ data: { schoolId: sid, email: form.email, password: form.password } }), "Acesso criado. Envie o login e a senha para a escola."); }}>
            <label className="grid gap-1 text-sm font-medium">E-mail de login
              <Input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="escola@exemplo.com" />
            </label>
            <label className="grid gap-1 text-sm font-medium">Senha
              <Input type="text" required minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="mínimo 6 caracteres" />
            </label>
            <Button type="submit" disabled={busy}>Criar acesso ao portal</Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

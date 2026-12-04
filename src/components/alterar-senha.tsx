import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function AlterarSenha({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const current = String(f.get("current")), next = String(f.get("next")), confirm = String(f.get("confirm"));
    if (next !== confirm) { toast.error("A confirmação não confere com a nova senha."); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: next, current_password: current } as never);
    setBusy(false);
    if (error) { toast.error("Senha atual incorreta ou nova senha inválida."); return; }
    toast.success("Senha alterada.");
    onOpenChange(false);
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Alterar minha senha</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5"><Label htmlFor="pw-cur">Senha atual</Label><Input id="pw-cur" name="current" type="password" required className="h-12 rounded-xl" /></div>
          <div className="space-y-1.5"><Label htmlFor="pw-new">Nova senha</Label><Input id="pw-new" name="next" type="password" minLength={6} required className="h-12 rounded-xl" /></div>
          <div className="space-y-1.5"><Label htmlFor="pw-conf">Confirmar nova senha</Label><Input id="pw-conf" name="confirm" type="password" minLength={6} required className="h-12 rounded-xl" /></div>
          <Button type="submit" disabled={busy} className="h-12 w-full rounded-xl font-bold">Salvar nova senha</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, type Profile } from "@/hooks/use-auth";
import { addMonths, computeAccess, todayISO } from "@/lib/access";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useServerFn } from "@tanstack/react-start";
import { resetUserPassword } from "@/lib/admin.functions";

export const Route = createFileRoute("/master")({
  head: () => ({
    meta: [
      { title: "Usuários — Hortanet" },
      { name: "description", content: "Aprovação e vencimento de usuários." },
      { property: "og:title", content: "Usuários — Hortanet" },
      { property: "og:description", content: "Aprovação e vencimento de usuários." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Master,
});

const label = {
  pending: ["Aguardando", "secondary"],
  blocked: ["Bloqueado", "destructive"],
  expired: ["Vencido", "destructive"],
  active: ["Ativo", "default"],
  master: ["Master", "outline"],
} as const;

function Master() {
  const { session, isMaster, loading } = useAuth();
  const navigate = useNavigate();
  const [rows, setRows] = useState<Profile[]>([]);
  const [dates, setDates] = useState<Record<string, string>>({});
  const resetFn = useServerFn(resetUserPassword);

  async function resetPassword(r: Profile) {
    const pwd = window.prompt(`Nova senha provisória para ${r.full_name || r.email} (mínimo 6 caracteres):`);
    if (!pwd) return;
    if (pwd.length < 6) { toast.error("A senha precisa ter pelo menos 6 caracteres."); return; }
    try {
      const res = await resetFn({ data: { userId: r.id, password: pwd } });
      if (res.ok) toast.success("Senha redefinida. Passe a senha provisória ao usuário.");
      else toast.error(res.error);
    } catch { toast.error("Não foi possível redefinir a senha."); }
  }

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .neq("id", session?.user.id ?? "")
      .order("created_at", { ascending: false });
    setRows(data ?? []);
  }, [session]);

  useEffect(() => {
    if (loading) return;
    if (!session || !isMaster) void navigate({ to: "/painel" });
    else void load();
  }, [loading, session, isMaster, navigate, load]);

  async function update(id: string, patch: Partial<Profile>, msg: string) {
    const { error } = await supabase.from("profiles").update(patch).eq("id", id);
    if (error) {
      toast.error("Não foi possível salvar.");
      return;
    }
    toast.success(msg);
    void load();
  }

  const today = todayISO();
  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b bg-card px-6 py-3">
        <Brand />
        <Button asChild variant="ghost"><Link to="/painel">Voltar ao painel</Link></Button>
      </header>
      <main className="mx-auto max-w-5xl p-6">
        <h1 className="text-2xl font-bold">Usuários</h1>
        <p className="text-muted-foreground">Autorize cadastros e defina o vencimento da mensalidade.</p>
        <div className="mt-6 space-y-3">
          {rows.length === 0 && <p className="text-muted-foreground">Nenhum usuário cadastrado ainda.</p>}
          {rows.map((r) => {
            const st = computeAccess({ isMaster: false, status: r.status, expiresAt: r.expires_at }, today);
            const [txt, variant] = label[st];
            const date = dates[r.id] ?? r.expires_at ?? addMonths(today, 1);
            return (
              <div key={r.id} className="grid gap-3 rounded-xl border bg-card p-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium">{r.full_name || r.email}</span>
                    <Badge variant={variant}>{txt}</Badge>
                  </div>
                  <p className="truncate text-sm text-muted-foreground">{r.email} · {r.company || "sem empresa"}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="text-sm text-muted-foreground" htmlFor={`d-${r.id}`}>Vence em</label>
                  <Input id={`d-${r.id}`} type="date" className="w-40" value={date}
                    onChange={(e) => setDates((d) => ({ ...d, [r.id]: e.target.value }))} />
                  <Button size="sm" variant="outline"
                    onClick={() => setDates((d) => ({ ...d, [r.id]: addMonths(r.expires_at && r.expires_at > today ? r.expires_at : today, 1) }))}>
                    +1 mês
                  </Button>
                  <Button size="sm" onClick={() => update(r.id, { status: "approved", expires_at: date }, "Acesso liberado.")}>
                    {r.status === "approved" ? "Salvar" : "Autorizar"}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => void resetPassword(r)}>Redefinir senha</Button>
                  {r.status !== "blocked" && (
                    <Button size="sm" variant="destructive" onClick={() => update(r.id, { status: "blocked" }, "Usuário bloqueado.")}>
                      Bloquear
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}

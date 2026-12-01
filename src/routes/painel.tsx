import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Clock, Ban, CalendarX, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/painel")({
  head: () => ({
    meta: [
      { title: "Painel — Hortanet" },
      { name: "description", content: "Seu painel no Hortanet." },
      { property: "og:title", content: "Painel — Hortanet" },
      { property: "og:description", content: "Seu painel no Hortanet." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Painel,
});

function fmt(d: string | null) {
  return d ? d.split("-").reverse().join("/") : "—";
}

function Painel() {
  const { session, profile, access, isMaster, loading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (!loading && !session) void navigate({ to: "/" });
  }, [loading, session, navigate]);

  if (loading || !profile) return <div className="p-10 text-muted-foreground">Carregando…</div>;

  const gate = {
    pending: { icon: Clock, t: "Aguardando liberação", d: "Seu cadastro foi recebido. O administrador precisa autorizar seu acesso." },
    blocked: { icon: Ban, t: "Acesso bloqueado", d: "Seu acesso foi bloqueado. Fale com o administrador." },
    expired: { icon: CalendarX, t: "Mensalidade vencida", d: `Seu acesso venceu em ${fmt(profile.expires_at)}. Regularize com o administrador.` },
  } as const;

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b bg-card px-6 py-3">
        <Brand />
        <div className="flex items-center gap-2">
          {isMaster && <Button asChild variant="secondary"><Link to="/master">Usuários</Link></Button>}
          <Button variant="ghost" onClick={() => void supabase.auth.signOut()}>Sair</Button>
        </div>
      </header>
      <main className="mx-auto max-w-3xl p-6">
        {access && access !== "active" && access !== "master" ? (
          (() => {
            const g = gate[access];
            return (
              <div className="mt-10 rounded-2xl border bg-card p-8 text-center">
                <g.icon className="mx-auto size-10 text-primary" />
                <h1 className="mt-4 text-2xl font-semibold">{g.t}</h1>
                <p className="mt-2 text-muted-foreground">{g.d}</p>
              </div>
            );
          })()
        ) : (
          <div className="mt-6">
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground">Olá, {profile.full_name || profile.email}</p>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border bg-card p-5">
                <p className="text-sm text-muted-foreground">Situação</p>
                <p className="mt-1 flex items-center gap-2 text-lg font-semibold"><CheckCircle2 className="size-5 text-primary" />{isMaster ? "Master" : "Ativo"}</p>
              </div>
              <div className="rounded-xl border bg-card p-5">
                <p className="text-sm text-muted-foreground">Vencimento</p>
                <p className="mt-1 text-lg font-semibold">{isMaster ? "Sem vencimento" : fmt(profile.expires_at)}</p>
              </div>
              <div className="rounded-xl border bg-card p-5">
                <p className="text-sm text-muted-foreground">Empresa</p>
                <p className="mt-1 truncate text-lg font-semibold">{profile.company || "—"}</p>
              </div>
            </div>
            <div className="mt-6 rounded-xl border border-dashed p-8 text-center text-muted-foreground">Os menus do sistema vão aparecer aqui.</div>
          </div>
        )}
      </main>
    </div>
  );
}

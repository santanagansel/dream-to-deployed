import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Clock, Ban, CalendarX, AlertTriangle } from "lucide-react";
import { todayISO } from "@/lib/access";
import { dueWarning } from "@/lib/subscriptions";
import { waLink } from "@/lib/whatsapp";
import { signOutToLogin } from "@/lib/sign-out";
import { useAuth } from "@/hooks/use-auth";
import { AppShell } from "@/components/app-shell";
import { Dashboard } from "@/components/dashboard";
import { Comunicados } from "@/components/comunicados";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/painel")({
  head: () => ({
    meta: [
      { title: "Painel — HortaNet" },
      { name: "description", content: "Seu painel no HortaNet." },
      { property: "og:title", content: "Painel — HortaNet" },
      { property: "og:description", content: "Seu painel no HortaNet." },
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
  const { session, profile, access, isMaster, isSchool, loading, expiresAt } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (!loading && !session) void navigate({ to: "/login" });
    else if (!loading && isSchool) void navigate({ to: "/portal-escola" });
  }, [loading, session, isSchool, navigate]);

  if (loading || !profile || isSchool) return <div className="p-10 text-muted-foreground">Carregando…</div>;

  const gate = {
    pending: { icon: Clock, t: "Aguardando liberação", d: "Seu cadastro foi recebido. O administrador precisa autorizar seu acesso." },
    blocked: { icon: Ban, t: "Acesso bloqueado", d: "Seu acesso foi bloqueado. Fale com o administrador." },
    expired: { icon: CalendarX, t: "Mensalidade vencida", d: `Seu acesso venceu em ${fmt(profile.expires_at)}. Regularize com o administrador.` },
  } as const;

  if (access && access !== "active" && access !== "master") {
    const g = gate[access];
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <div className="w-full max-w-md rounded-3xl border bg-card p-8 text-center">
          <g.icon className="mx-auto size-10 text-primary" />
          <h1 className="mt-4 text-2xl font-semibold text-heading">{g.t}</h1>
          <p className="mt-2 text-muted-foreground">{g.d}</p>
          <Button variant="outline" className="mt-6" onClick={() => void signOutToLogin()}>Sair</Button>
        </div>
      </div>
    );
  }

  return (
    <AppShell company={profile.company || "HortaNet"} userName={profile.full_name || profile.email} isMaster={isMaster}>
      {(() => {
        const n = dueWarning(access, expiresAt, todayISO());
        if (n === null) return null;
        const when = n === 0 ? "hoje" : n === 1 ? "amanhã" : `em ${n} dias`;
        const wa = waLink("65993301170", `Olá! Quero renovar minha mensalidade do HortaNet (vence ${fmt(expiresAt)}).`);
        return (
          <div role="alert" className="mb-4 grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-xl border border-highlight/40 bg-highlight/10 p-4">
            <AlertTriangle className="size-6 shrink-0 text-highlight" />
            <div className="min-w-0">
              <p className="font-semibold text-heading">Sua mensalidade vence {when} ({fmt(expiresAt)}).</p>
              <p className="text-sm text-muted-foreground">Regularize para evitar o bloqueio automático do sistema.</p>
              {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-semibold text-primary underline">Falar no WhatsApp</a>}
            </div>
          </div>
        );
      })()}
      <Comunicados />
      <Dashboard />
    </AppShell>
  );
}

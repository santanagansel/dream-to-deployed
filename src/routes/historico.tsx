import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { AppShell } from "@/components/app-shell";
import { Historico } from "@/components/historico";

export const Route = createFileRoute("/historico")({
  head: () => ({ meta: [
    { title: "Histórico de Entregas — HortaNet" },
    { name: "description", content: "Consulte suas entregas por escola e período, visualize comprovantes e reimprima no HortaNet." },
    { property: "og:title", content: "Histórico de Entregas — HortaNet" },
    { property: "og:description", content: "Consulte entregas, visualize comprovantes e reimprima no HortaNet." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex" },
  ] }),
  component: Page,
});

function Page() {
  const { session, profile, access, isMaster, loading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (loading) return;
    if (!session) void navigate({ to: "/login" });
    else if (access && access !== "active" && access !== "master") void navigate({ to: "/painel" });
  }, [loading, session, access, navigate]);
  if (loading || !profile) return <div className="p-10 text-muted-foreground">Carregando…</div>;
  return (
    <AppShell company={profile.company || "HortaNet"} userName={profile.full_name || profile.email} isMaster={isMaster}>
      <Historico />
    </AppShell>
  );
}

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { AppShell } from "@/components/app-shell";
import { NovaEntrega } from "@/components/entrega";

export const Route = createFileRoute("/entrega")({
  head: () => ({ meta: [{ title: "Nova Entrega — HortaNet" }, { name: "description", content: "Registre produtos entregues às escolas e imprima comprovantes no HortaNet." }, { property: "og:title", content: "Nova Entrega — HortaNet" }, { property: "og:description", content: "Registre entregas às escolas com o HortaNet." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, { name: "robots", content: "noindex" }] }),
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
      <NovaEntrega />
    </AppShell>
  );
}

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { AppShell } from "@/components/app-shell";
import { MinhaMarca } from "@/components/minha-marca";

export const Route = createFileRoute("/minha-marca")({
  head: () => ({ meta: [{ title: "Minha Marca — HortaNet" }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

function Page() {
  const { session, profile, access, isMaster, loading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (loading) return;
    if (!session) void navigate({ to: "/" });
    else if (access && access !== "active" && access !== "master") void navigate({ to: "/painel" });
  }, [loading, session, access, navigate]);
  if (loading || !profile) return <div className="p-10 text-muted-foreground">Carregando…</div>;
  return (
    <AppShell company={profile.company || "HortaNet"} userName={profile.full_name || profile.email} isMaster={isMaster}>
      <MinhaMarca />
    </AppShell>
  );
}

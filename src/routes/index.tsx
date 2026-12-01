import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Hortanet — Entrar ou cadastrar" },
      { name: "description", content: "Acesse o Hortanet ou solicite seu cadastro." },
      { property: "og:title", content: "Hortanet — Entrar ou cadastrar" },
      { property: "og:description", content: "Acesse o Hortanet ou solicite seu cadastro." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { session, loading } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!loading && session) void navigate({ to: "/painel" });
  }, [loading, session, navigate]);

  async function onLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: String(f.get("email")),
      password: String(f.get("password")),
    });
    setBusy(false);
    if (error) toast.error("E-mail ou senha incorretos, ou e-mail ainda não confirmado.");
  }

  async function onSignup(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    const { error } = await supabase.auth.signUp({
      email: String(f.get("email")),
      password: String(f.get("password")),
      options: {
        emailRedirectTo: window.location.origin,
        data: { full_name: String(f.get("full_name")), company: String(f.get("company")) },
      },
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setSent(true);
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="hidden flex-col justify-between bg-primary p-12 text-primary-foreground lg:flex">
        <div className="[&_span]:text-primary-foreground"><Brand /></div>
        <div>
          <h1 className="text-5xl font-bold leading-tight">Sua operação,<br />sob controle.</h1>
          <p className="mt-4 max-w-md text-primary-foreground/80">
            Cada cliente com seu próprio espaço, acesso liberado pelo administrador e mensalidade sempre em dia.
          </p>
        </div>
        <p className="text-sm text-primary-foreground/60">© Hortanet</p>
      </section>
      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden"><Brand /></div>
          {sent ? (
            <div className="rounded-xl border bg-card p-6">
              <h2 className="text-xl font-semibold">Cadastro enviado!</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Confirme seu e-mail pelo link que enviamos. Depois, seu acesso fica aguardando a liberação do administrador.
              </p>
              <Button className="mt-4 w-full" variant="outline" onClick={() => setSent(false)}>Voltar</Button>
            </div>
          ) : (
            <Tabs defaultValue="login">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">Entrar</TabsTrigger>
                <TabsTrigger value="signup">Cadastrar usuário</TabsTrigger>
              </TabsList>
              <TabsContent value="login">
                <form onSubmit={onLogin} className="mt-4 space-y-4">
                  <Field id="l-email" name="email" label="E-mail" type="email" />
                  <Field id="l-pass" name="password" label="Senha" type="password" />
                  <Button type="submit" className="w-full" disabled={busy}>Entrar</Button>
                </form>
              </TabsContent>
              <TabsContent value="signup">
                <form onSubmit={onSignup} className="mt-4 space-y-4">
                  <Field id="s-name" name="full_name" label="Nome completo" />
                  <Field id="s-company" name="company" label="Empresa" />
                  <Field id="s-email" name="email" label="E-mail" type="email" />
                  <Field id="s-pass" name="password" label="Senha" type="password" minLength={6} />
                  <Button type="submit" className="w-full" disabled={busy}>Solicitar acesso</Button>
                </form>
              </TabsContent>
            </Tabs>
          )}
        </div>
      </section>
    </main>
  );
}

function Field(props: { id: string; name: string; label: string; type?: string; minLength?: number }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={props.id}>{props.label}</Label>
      <Input id={props.id} name={props.name} type={props.type ?? "text"} required minLength={props.minLength} />
    </div>
  );
}

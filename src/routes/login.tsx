import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { BrandLogo } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/login")({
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
  component: Login,
});

function Login() {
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
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md rounded-[2rem] border bg-card px-8 py-12 shadow-xl shadow-foreground/5">
        <Button asChild variant="link" className="mb-4 px-0"><Link to="/">← Voltar ao site</Link></Button>
        <div className="flex justify-center"><BrandLogo className="h-36" /></div>
        <h1 className="mt-8 text-center text-4xl font-bold text-heading">HortaNet</h1>
        <p className="mt-2 text-center italic text-muted-foreground">Do plantio à entrega, tudo sob controle</p>
        {sent ? (
          <div className="mt-8 text-center">
            <h2 className="text-xl font-semibold">Cadastro enviado!</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Seu cadastro foi recebido e aguarda a liberação do administrador.
            </p>
            <Button className="mt-6 h-12 w-full rounded-xl" variant="outline" onClick={() => setSent(false)}>Voltar</Button>
          </div>
        ) : (
          <Tabs defaultValue="login" className="mt-8">
            <TabsList className="grid h-12 w-full grid-cols-2 rounded-xl">
              <TabsTrigger value="login" className="rounded-lg data-[state=active]:text-primary">Entrar</TabsTrigger>
              <TabsTrigger value="signup" className="rounded-lg data-[state=active]:text-primary">Cadastrar</TabsTrigger>
            </TabsList>
            <TabsContent value="login">
              <form onSubmit={onLogin} className="mt-6 space-y-5">
                <Field id="l-email" name="email" label="E-mail" type="email" />
                <Field id="l-pass" name="password" label="Senha" type="password" />
                <Button type="submit" className="h-12 w-full rounded-xl text-base font-bold" disabled={busy}>Acessar Sistema</Button>
                <a href="https://wa.me/5565993301170?text=Ol%C3%A1%2C%20esqueci%20minha%20senha%20do%20HortaNet." target="_blank" rel="noreferrer"
                  className="block text-center text-sm font-semibold text-primary underline-offset-4 hover:underline">
                  Esqueci minha senha — falar com o suporte
                </a>
              </form>
            </TabsContent>
            <TabsContent value="signup">
              <form onSubmit={onSignup} className="mt-6 space-y-5">
                <Field id="s-name" name="full_name" label="Nome completo" />
                <Field id="s-company" name="company" label="Empresa" />
                <Field id="s-email" name="email" label="E-mail" type="email" />
                <Field id="s-pass" name="password" label="Senha" type="password" minLength={6} />
                <Button type="submit" className="h-12 w-full rounded-xl text-base font-bold" disabled={busy}>Solicitar acesso</Button>
              </form>
            </TabsContent>
          </Tabs>
        )}
      </div>
    </main>
  );
}

function Field(props: { id: string; name: string; label: string; type?: string; minLength?: number }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={props.id} className="font-semibold">{props.label}</Label>
      <Input id={props.id} name={props.name} type={props.type ?? "text"} className="h-12 rounded-xl" required minLength={props.minLength} />
    </div>
  );
}

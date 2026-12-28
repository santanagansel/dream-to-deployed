import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { BrandMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { waLink } from "@/lib/whatsapp";

const navLink =
  "rounded-full px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-heading sm:px-3.5 sm:text-sm";
const activeNav = { className: `${navLink} bg-secondary font-semibold text-heading` };
const inactiveNav = { className: navLink };

export function SiteShell({ children, contactText }: { children: ReactNode; contactText?: string }) {
  const { session } = useAuth();
  const destination = session ? "/painel" : "/login";
  const whatsapp = waLink(
    "65993301170",
    contactText ?? "Olá! Gostaria de conhecer o HortaNet e saber mais sobre o acesso ao sistema.",
  );

  return (
    <div className="hortanet-site flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border/80 bg-card/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3.5 sm:gap-4 sm:px-8">
          <Link to="/" aria-label="HortaNet — início" className="flex shrink-0 items-center gap-2">
            <BrandMark className="size-8 sm:size-9" />
            <div className="leading-none">
              <span className="block text-base font-bold tracking-tight text-heading sm:text-xl">HortaNet</span>
              <span className="hidden text-[10px] font-semibold tracking-wider text-highlight sm:block">GESTÃO NO PNAE</span>
            </div>
          </Link>
          <nav aria-label="Menu principal" className="flex min-w-0 items-center gap-0.5 sm:gap-1.5">
            <Link to="/" activeOptions={{ exact: true }} activeProps={activeNav} inactiveProps={inactiveNav}>
              Início
            </Link>
            <a href="/#como-funciona" className={`${navLink} hidden md:inline-flex`}>
              Como funciona
            </a>
            <Link to="/central-do-produtor" activeProps={activeNav} inactiveProps={inactiveNav}>
              <span>Central<span className="hidden sm:inline"> do Produtor</span></span>
            </Link>
            <Button asChild variant="outline" className="ml-1 h-9 rounded-full border-primary/40 px-3 text-xs font-semibold text-heading hover:bg-secondary hover:text-heading sm:ml-2 sm:h-10 sm:px-5 sm:text-sm">
              <Link to={destination}>{session ? "Meu painel" : "Entrar"}</Link>
            </Button>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <Link to="/" className="flex items-center gap-2 font-bold text-heading">
              <BrandMark className="size-8" />
              <span className="text-lg tracking-tight">HortaNet</span>
            </Link>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
              <span className="font-semibold text-heading">www.hortanet.com.br</span>
              <a href="mailto:suporte@hortanet.com.br" className="font-medium text-foreground hover:text-primary">
                suporte@hortanet.com.br
              </a>
              {whatsapp && (
                <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="font-medium text-foreground hover:text-primary">
                  WhatsApp (65) 99330-1170
                </a>
              )}
              <a href="https://antigo.hortanet.com.br" target="_blank" rel="noopener noreferrer" className="text-muted-foreground underline underline-offset-4 hover:text-heading">
                Acessar sistema antigo
              </a>
            </div>
          </div>
          <div className="mt-6 flex flex-col justify-between gap-2 border-t border-border pt-5 text-xs text-muted-foreground sm:flex-row sm:items-center">
            <p>Gestão para Agricultura Familiar e entregas no PNAE.</p>
            <div className="flex items-center gap-4">
              <Link to="/central-do-produtor" className="hover:text-heading">Central do Produtor</Link>
              <Link to={destination} className="hover:text-heading">{session ? "Meu painel" : "Entrar no sistema"}</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
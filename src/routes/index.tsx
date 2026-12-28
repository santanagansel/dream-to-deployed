import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, Check, ClipboardList, FileText, MessageCircle, Package } from "lucide-react";
import { SiteShell } from "@/components/site-chrome";
import { SiteGallery } from "@/components/site-gallery";
import { SiteSchoolPortal } from "@/components/site-school-portal";
import { DashboardPhone, InvoicesPhone } from "@/components/site-phones";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { waLink } from "@/lib/whatsapp";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "HortaNet — Gestão para Agricultura Familiar e entregas no PNAE" },
    { name: "description", content: "Sistema para produtores da Agricultura Familiar, cooperativas e fornecedores do PNAE. Contratos por escola, entregas, comprovantes, faturas em PDF e financeiro." },
    { property: "og:title", content: "HortaNet — Gestão para Agricultura Familiar e PNAE" },
    { property: "og:description", content: "Organize contratos de merenda escolar, entregas do PNAE, comprovantes, faturas em PDF e Portal da Escola em um só lugar." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Home,
});

const essentials = [
  { icon: ClipboardList, title: "Contratos e cotas por escola", text: "Cada contrato organizado por escola, com o preço combinado, a cota e o saldo que falta entregar sempre à vista." },
  { icon: Package, title: "Entregas e comprovantes", text: "Registre a entrega pelo celular, imprima o comprovante em térmica de 80 mm e envie o aviso no WhatsApp oficial da escola." },
  { icon: FileText, title: "Faturas e Portal da Escola", text: "Fatura em PDF pronta para prestar contas e um portal exclusivo para a escola acompanhar entregas, notas e saldos." },
];

const steps = [
  ["1", "Cadastre e organize", "Contratos, escolas, produtos e cotas cadastrados uma vez — depois é só acompanhar."],
  ["2", "Entregue e registre", "Na entrega, registre pelo celular, imprima o comprovante e colha a assinatura na hora."],
  ["3", "Fature e acompanhe", "Gere a fatura em PDF, lance a nota fiscal e veja o financeiro, as contas e o estoque em tempo real."],
];

function Home() {
  const { session } = useAuth();
  const contact = waLink("65993301170", "Olá! Gostaria de conhecer o HortaNet e saber mais sobre o acesso ao sistema.");
  const destination = session ? "/painel" : "/login";

  return (
    <SiteShell>
      <section className="overflow-x-clip bg-card">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-12 sm:px-8 sm:py-20 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-secondary px-3.5 py-1.5 text-xs font-semibold text-heading">
              <span className="size-2 rounded-full bg-highlight" aria-hidden="true" />
              Agricultura Familiar · Entregas no PNAE
            </p>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight text-heading sm:text-6xl">
              Do plantio à entrega na escola,
              <span className="block text-highlight">tudo sob controle.</span>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
              Feito para produtores, cooperativas e associações que fornecem hortifrúti para a merenda escolar e as chamadas públicas do PNAE.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {contact && (
                <Button asChild variant="highlight" className="h-12 rounded-full px-6 text-base shadow-md shadow-highlight/20">
                  <a href={contact} target="_blank" rel="noopener noreferrer"><MessageCircle />Falar no WhatsApp</a>
                </Button>
              )}
              <Button asChild variant="outline" className="h-12 rounded-full px-6 text-base text-heading">
                <a href="#como-funciona">Ver como funciona</a>
              </Button>
            </div>
            <p className="mt-5 text-sm text-muted-foreground">
              Direto do celular, sem papelada. <strong className="font-semibold text-foreground">(65) 99330-1170</strong>
            </p>
          </div>
          <DashboardPhone />
        </div>
      </section>

      <section className="border-y border-border/70 bg-background">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
          <h2 className="text-3xl font-bold tracking-tight text-heading sm:text-4xl">O essencial, sem complicação</h2>
          <p className="mt-3 max-w-xl text-muted-foreground">Tudo o que a sua operação precisa para abastecer a merenda — num lugar só.</p>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {essentials.map(({ icon: Icon, title, text }) => (
              <article key={title} className="rounded-2xl border border-border bg-card p-6 shadow-xs">
                <span className="inline-flex size-11 items-center justify-center rounded-xl bg-secondary text-primary">
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-5 text-lg font-bold text-heading">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="como-funciona" className="scroll-mt-20 bg-card">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
          <h2 className="text-3xl font-bold tracking-tight text-heading sm:text-4xl">Como funciona</h2>
          <p className="mt-3 text-muted-foreground">Três passos, do contrato ao pagamento.</p>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {steps.map(([number, title, text]) => (
              <article key={number}>
                <span className="inline-flex size-10 items-center justify-center rounded-full border-2 border-highlight text-sm font-bold text-highlight">
                  {number}
                </span>
                <h3 className="mt-4 text-lg font-bold text-heading">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <SiteGallery />

      <section className="overflow-x-clip bg-card">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold leading-tight tracking-tight text-heading sm:text-4xl">Fatura pronta, sem retrabalho</h2>
            <p className="mt-4 max-w-lg leading-relaxed text-muted-foreground">
              As entregas do período viram fatura num toque. Você vê o que já foi pago, o que está pendente e imprime ou envia o PDF direto do celular.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-foreground">
              {[
                "Status de cada fatura: paga ou pendente",
                "Recebimento com nota fiscal e retenção de imposto na hora",
                "Caixa, contas bancárias, despesas e relatórios no mesmo lugar",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-highlight" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <InvoicesPhone />
        </div>
      </section>

      <SiteSchoolPortal />

      <section className="bg-card">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
          <div className="grid items-center gap-8 rounded-3xl bg-heading p-6 text-primary-foreground sm:p-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
            <div>
              <p className="text-xs font-bold tracking-wider text-highlight-foreground/80">NOVO · CENTRAL DO PRODUTOR</p>
              <h2 className="mt-3 text-3xl font-bold leading-tight sm:text-4xl">Informação da agricultura, com fonte oficial</h2>
              <p className="mt-4 leading-relaxed text-primary-foreground/85">
                Chamadas públicas, crédito, preços, cursos e prazos — reunidos para quem produz, começando por Mato Grosso. Nada entra sem o link da fonte oficial.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-primary-foreground/90">
                {[
                  "Editais do PNAE e compras públicas da sua região",
                  "Prazos destacados, para não perder a data",
                  "Sempre com botão para conferir na fonte oficial",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 size-4 shrink-0 text-highlight" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl bg-card p-6 text-foreground shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <span className="rounded-full bg-secondary px-3 py-1 text-primary">CHAMADAS E EDITAIS</span>
                <span className="rounded-full bg-highlight/15 px-3 py-1 text-highlight">Acesso livre</span>
              </div>
              <h3 className="mt-4 text-lg font-bold leading-snug text-heading">Chamadas Públicas do PNAE — Mato Grosso</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Compra de alimentos da Agricultura Familiar para a merenda escolar. Acompanhe prazos, documentos e editais conferidos.
              </p>
              <Button asChild className="mt-5 h-11 rounded-full px-5">
                <Link to="/central-do-produtor">Abrir Central do Produtor<ArrowUpRight /></Link>
              </Button>
              <p className="mt-4 text-xs text-muted-foreground">Todas as publicações trazem o link direto da fonte oficial.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-card">
        <div className="mx-auto max-w-2xl px-5 pb-16 pt-4 text-center sm:px-8 sm:pb-24">
          <h2 className="text-3xl font-bold tracking-tight text-heading sm:text-4xl">Quer ver o HortaNet funcionando?</h2>
          <p className="mt-3 text-muted-foreground">Chame no WhatsApp e a gente mostra o sistema na prática, sem compromisso.</p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {contact && (
              <Button asChild variant="highlight" className="h-12 rounded-full px-7 text-base shadow-md shadow-highlight/20">
                <a href={contact} target="_blank" rel="noopener noreferrer"><MessageCircle />Falar no WhatsApp</a>
              </Button>
            )}
            <Button asChild variant="ghost" className="h-12 rounded-full px-5 text-heading">
              <Link to={destination}>{session ? "Abrir meu painel" : "Já tenho acesso"}<ArrowRight /></Link>
            </Button>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}

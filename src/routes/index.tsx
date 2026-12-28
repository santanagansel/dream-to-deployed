import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ClipboardList, Truck, FileText, Package, ChartNoAxesCombined, Smartphone, MessageCircle, Check, Leaf, Sprout } from "lucide-react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { waLink } from "@/lib/whatsapp";
import { SiteGallery } from "@/components/site-gallery";
import { SiteSchoolPortal } from "@/components/site-school-portal";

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

const applications = [
  { title: "Chamadas públicas do PNAE", text: "Acompanhe o contrato de cada escola municipal ou estadual e o saldo exato de cada produto para entregar no prazo, sem ultrapassar nem deixar cotas sobrando." },
  { title: "Produtores da Agricultura Familiar", text: "Registre as entregas no celular direto na roça ou no caminhão, imprima o comprovante para assinatura e envie o resumo no WhatsApp oficial da escola." },
  { title: "Cooperativas e associações", text: "Centralize produtos, preços por contrato escolar, equipe de entregadores, estoque e fechamento financeiro mensal em um único sistema." },
  { title: "Prestação de contas sem papelada", text: "Gere faturas A4 consolidadas em PDF para secretarias e nutricionistas e libere o Portal da Escola para conferência de entregas e saldos." },
];

const resources = [
  { icon: ClipboardList, title: "Contratos por escola", text: "Produtos, preços e quantidades próprios para cada escola, com acompanhamento do saldo contratado." },
  { icon: Truck, title: "Entregas e comprovantes", text: "Lance as entregas, corrija produtos e quantidades antes de faturar e imprima comprovantes em térmica de 80 mm." },
  { icon: FileText, title: "Faturas profissionais", text: "Escolha os produtos que serão faturados e gere documentos A4 em PDF para enviar à escola." },
  { icon: Package, title: "Estoque integrado", text: "Acompanhe suas mercadorias com baixa automática nas entregas e histórico de movimentações." },
  { icon: ChartNoAxesCombined, title: "Financeiro e relatórios", text: "Organize recebimentos, caixa e despesas por categoria, com relatórios para acompanhar os resultados." },
  { icon: Smartphone, title: "Sua gestão no celular", text: "Instale o HortaNet na tela inicial e leve sua operação para onde as entregas acontecem." },
];

function Home() {
  const { session } = useAuth();
  const contact = waLink("65993301170", "Olá! Gostaria de conhecer o HortaNet e saber mais sobre o acesso ao sistema.");
  const destination = session ? "/painel" : "/login";
  return (
    <div className="hortanet-site bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <Link to="/" aria-label="HortaNet — início"><Brand /></Link>
          <nav aria-label="Menu principal" className="flex shrink-0 items-center gap-1 sm:gap-3">
            <Button asChild variant="ghost" className="h-10 px-2 font-semibold text-heading sm:px-4"><Link to="/central-do-produtor" aria-label="Central do Produtor"><Sprout className="hidden sm:block" /><span>Central<span className="hidden sm:inline"> do Produtor</span></span></Link></Button>
            <Button asChild variant="highlight" className="h-10 px-3 sm:px-4"><Link to={destination} aria-label={session ? "Meu painel" : "Entrar no sistema"}>{session ? "Meu painel" : <span>Entrar<span className="hidden sm:inline"> no sistema</span></span>}<ArrowRight className="hidden sm:block" /></Link></Button>
          </nav>
        </div>
      </header>
      <main>
        <section className="site-hero relative isolate overflow-hidden">
          <img src="/hortanet-hortifruti.jpg" alt="Hortifrúti fresco organizado para distribuição" className="absolute inset-0 -z-20 h-full w-full object-cover" fetchPriority="high" />
          <div className="site-hero-shade absolute inset-0 -z-10" />
          <div className="mx-auto flex max-w-6xl flex-col justify-center px-5 py-14 sm:px-8 sm:py-20">
            <p className="mb-5 flex items-center gap-2 text-sm font-semibold text-site-on-hero"><Leaf className="size-4" /> Agricultura Familiar · Entregas no PNAE</p>
            <h1 className="text-5xl font-bold leading-tight text-site-on-hero sm:text-7xl">HortaNet</h1>
            <p className="mt-5 max-w-xl text-2xl font-medium leading-snug text-site-on-hero sm:text-4xl">Do plantio à entrega na escola,<br className="hidden sm:block" /> tudo sob controle.</p>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-site-on-hero/90 sm:text-lg">Feito sob medida para produtores da Agricultura Familiar, cooperativas e associações que fornecem hortifrúti para a merenda escolar e chamadas públicas do PNAE.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild variant="highlight" className="h-12 px-6 text-base"><Link to={destination}>{session ? "Abrir meu painel" : "Acessar sistema"}<ArrowRight /></Link></Button>
              {contact && <Button asChild variant="outline" className="h-12 border-site-on-hero/50 bg-transparent px-6 text-base text-site-on-hero hover:bg-site-on-hero/10 hover:text-site-on-hero"><a href={contact} target="_blank" rel="noopener noreferrer"><MessageCircle />Falar no WhatsApp</a></Button>}
            </div>
          </div>
        </section>
        <section className="border-b border-border bg-card">
          <div className="mx-auto grid max-w-6xl gap-4 px-5 py-6 text-sm font-medium sm:grid-cols-3 sm:px-8">
            {["Feito para Agricultura Familiar e PNAE", "Controle de cotas e contratos por escola", "Comprovantes, faturas e Portal da Escola"].map(item => <p key={item} className="flex items-center gap-2"><Check className="size-4 shrink-0 text-primary" />{item}</p>)}
          </div>
        </section>
        <section className="border-b border-border">
          <div className="mx-auto flex max-w-6xl flex-col justify-between gap-5 px-5 py-10 sm:flex-row sm:items-center sm:px-8">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-sm font-semibold uppercase text-highlight"><Sprout className="size-4" />Central do Produtor</p>
              <h2 className="mt-2 text-2xl font-bold leading-tight text-heading sm:text-3xl">Editais, crédito e prazos da Agricultura Familiar.</h2>
              <p className="mt-2 max-w-2xl leading-relaxed text-muted-foreground">Chamadas públicas do PNAE, programas, cursos e datas importantes em Mato Grosso, reunidos em um só lugar e sempre com o link da fonte oficial. Acesso livre, sem cadastro.</p>
            </div>
            <Button asChild variant="outline" className="h-12 shrink-0 px-6 text-base"><Link to="/central-do-produtor">Ver informações<ArrowRight /></Link></Button>
          </div>
        </section>
        <section className="bg-secondary">
          <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-16">
            <p className="text-sm font-semibold uppercase text-highlight">Para que serve e onde aplicar</p>
            <h2 className="mt-3 max-w-2xl text-3xl font-bold leading-tight text-heading sm:text-4xl">Pensado para quem abastece a merenda escolar pelo PNAE.</h2>
            <p className="mt-4 max-w-2xl leading-relaxed text-muted-foreground">O HortaNet organiza a rotina de quem produz e entrega alimentos na rede pública de ensino, reduzindo erros nas entregas e facilitando a prestação de contas.</p>
            <div className="mt-9 grid gap-8 sm:grid-cols-2">
              {applications.map(({ title, text }) => <article key={title} className="border-t border-border pt-5"><h3 className="text-lg font-semibold text-heading">{title}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p></article>)}
            </div>
          </div>
        </section>
        <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
          <p className="text-sm font-semibold uppercase text-highlight">Da entrega ao recebimento</p>
          <h2 className="mt-3 max-w-2xl text-3xl font-bold leading-tight text-heading sm:text-4xl">Cada etapa da sua operação,<br className="hidden sm:block" /> no mesmo lugar.</h2>
          <div className="mt-10 grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {resources.map(({ icon: Icon, title, text }) => <article key={title} className="border-t border-border pt-6"><Icon className="mb-4 size-7 text-primary" /><h3 className="text-lg font-semibold text-heading">{title}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p></article>)}
          </div>
        </section>
        <SiteGallery />
        <SiteSchoolPortal />
        <section className="bg-secondary">
          <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-16">
            <h2 className="text-3xl font-bold text-heading">Uma rotina mais organizada.</h2>
            <div className="mt-9 grid gap-8 sm:grid-cols-3">
              {[
                ["01", "Cadastre e organize", "Prepare os produtos, as escolas e seus contratos com preços e quantidades definidos."],
                ["02", "Entregue e registre", "Escolha a escola, lance os produtos e tenha o comprovante pronto para imprimir ou enviar pelo WhatsApp."],
                ["03", "Fature e acompanhe", "Gere as faturas e acompanhe recebimentos, despesas e o resultado da sua operação."],
              ].map(([number, title, text]) => <article key={number}><span className="text-3xl font-bold text-highlight">{number}</span><h3 className="mt-3 text-lg font-semibold text-heading">{title}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p></article>)}
            </div>
          </div>
        </section>
        <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div><p className="text-sm font-semibold text-highlight">Vamos conversar?</p><h2 className="mt-3 text-3xl font-bold text-heading">Conheça o HortaNet de perto.</h2><p className="mt-3 max-w-xl leading-relaxed text-muted-foreground">Tire suas dúvidas sobre o sistema e saiba como solicitar seu acesso.</p><p className="mt-3 text-sm text-muted-foreground">WhatsApp: (65) 99330-1170</p></div>
            {contact && <Button asChild variant="highlight" className="h-12 shrink-0 px-6 text-base"><a href={contact} target="_blank" rel="noopener noreferrer"><MessageCircle />Falar sobre o HortaNet</a></Button>}
          </div>
        </section>
      </main>
      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-5 py-7 sm:flex-row sm:items-center sm:px-8"><Brand /><p className="text-xs text-muted-foreground">HortaNet · Do plantio à entrega, tudo sob controle.</p><div className="flex flex-col items-start gap-1"><Button asChild variant="link" className="justify-start px-0"><Link to={destination}>{session ? "Meu painel" : "Entrar no sistema"}<ArrowRight /></Link></Button><Button asChild variant="link" className="justify-start px-0"><Link to="/central-do-produtor">Central do Produtor<ArrowRight /></Link></Button><Button asChild variant="link" className="h-auto justify-start px-0 text-xs"><a href="https://antigo.hortanet.com.br" target="_blank" rel="noopener noreferrer">Acessar sistema antigo<ArrowRight /></a></Button></div></div>
      </footer>
    </div>
  );
}

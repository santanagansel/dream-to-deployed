import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ClipboardList, Truck, FileText, Package, ChartNoAxesCombined, Smartphone, MessageCircle, Check, Leaf } from "lucide-react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import harvest from "@/assets/hortanet-hortifruti.jpg.asset.json";
import { waLink } from "@/lib/whatsapp";
import { SiteGallery } from "@/components/site-gallery";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "HortaNet — Gestão de hortifrúti e entregas escolares" },
    { name: "description", content: "Contratos por escola, entregas, comprovantes, faturas em PDF, estoque e financeiro. Conheça o HortaNet e simplifique sua rotina." },
    { property: "og:title", content: "HortaNet — Do plantio à entrega, tudo sob controle" },
    { property: "og:description", content: "Gestão de hortifrúti e entregas escolares, no celular ou computador. Conheça os recursos do HortaNet." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { property: "og:image", content: harvest.url },
    { name: "twitter:image", content: harvest.url },
  ] }),
  component: Home,
});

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
          <Button asChild variant="highlight" className="h-10 px-4"><Link to={destination}>{session ? "Meu painel" : "Entrar no sistema"}<ArrowRight /></Link></Button>
        </div>
      </header>
      <main>
        <section className="site-hero relative isolate overflow-hidden">
          <img src={harvest.url} alt="Hortifrúti fresco organizado para distribuição" className="absolute inset-0 -z-20 h-full w-full object-cover" fetchPriority="high" />
          <div className="site-hero-shade absolute inset-0 -z-10" />
          <div className="mx-auto flex max-w-6xl flex-col justify-center px-5 py-14 sm:px-8 sm:py-20">
            <p className="mb-5 flex items-center gap-2 text-sm font-semibold text-site-on-hero"><Leaf className="size-4" /> Gestão de hortifrúti e entregas escolares</p>
            <h1 className="text-5xl font-bold leading-tight text-site-on-hero sm:text-7xl">HortaNet</h1>
            <p className="mt-5 max-w-xl text-2xl font-medium leading-snug text-site-on-hero sm:text-4xl">Do plantio à entrega,<br className="hidden sm:block" /> tudo sob controle.</p>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-site-on-hero/90 sm:text-lg">Contratos, entregas e financeiro em um só lugar. Mais organização para quem produz e abastece escolas, menos complicação na rotina.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild variant="highlight" className="h-12 px-6 text-base"><Link to={destination}>{session ? "Abrir meu painel" : "Acessar sistema"}<ArrowRight /></Link></Button>
              {contact && <Button asChild variant="outline" className="h-12 border-site-on-hero/50 bg-transparent px-6 text-base text-site-on-hero hover:bg-site-on-hero/10 hover:text-site-on-hero"><a href={contact} target="_blank" rel="noopener noreferrer"><MessageCircle />Falar no WhatsApp</a></Button>}
            </div>
          </div>
        </section>
        <section className="border-b border-border bg-card">
          <div className="mx-auto grid max-w-6xl gap-4 px-5 py-6 text-sm font-medium sm:grid-cols-3 sm:px-8">
            {["Produtos e preços por escola", "Comprovantes e faturas em PDF", "No celular e no computador"].map(item => <p key={item} className="flex items-center gap-2"><Check className="size-4 shrink-0 text-primary" />{item}</p>)}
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
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-5 py-7 sm:flex-row sm:items-center sm:px-8"><Brand /><p className="text-xs text-muted-foreground">HortaNet · Do plantio à entrega, tudo sob controle.</p><div className="flex flex-col items-start gap-1"><Button asChild variant="link" className="justify-start px-0"><Link to={destination}>{session ? "Meu painel" : "Entrar no sistema"}<ArrowRight /></Link></Button><Button asChild variant="link" className="h-auto justify-start px-0 text-xs"><a href="http://187.77.246.165:3500" target="_blank" rel="noopener noreferrer">Acessar sistema antigo<ArrowRight /></a></Button></div></div>
      </footer>
    </div>
  );
}

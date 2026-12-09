import { CheckCircle2, Clock, FileText, Package, School, Truck } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function SiteSchoolPortal() {
  return (
    <section className="border-b border-border bg-secondary">
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
        <p className="text-sm font-semibold uppercase text-highlight">Mais transparência para as escolas</p>
        <h2 className="mt-3 text-3xl font-bold text-heading sm:text-4xl">Portal da Escola</h2>
        <p className="mt-4 max-w-2xl leading-relaxed text-muted-foreground">Um espaço exclusivo para o responsável acompanhar as entregas, as faturas e os produtos do contrato da sua escola, no celular ou no computador.</p>
        <div className="mt-9 grid gap-7 sm:grid-cols-3">
          {[
            { icon: Truck, title: "Entregas e comprovantes", text: "Consulte as entregas por mês, confira os produtos recebidos e visualize ou imprima cada comprovante." },
            { icon: FileText, title: "Faturas em aberto e pagas", text: "Acompanhe as faturas da escola e baixe os documentos em PDF para a prestação de contas." },
            { icon: Package, title: "Contrato e saldo", text: "Veja as quantidades contratadas, o que já foi entregue e o saldo de cada produto, com impressão e PDF." },
          ].map(({ icon: Icon, title, text }) => (
            <article key={title} className="border-t border-border pt-5">
              <Icon className="mb-3 size-6 text-primary" />
              <h3 className="text-lg font-semibold text-heading">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
            </article>
          ))}
        </div>
        <figure className="mx-auto mt-10 max-w-4xl">
          <div className="overflow-hidden rounded-lg border border-border bg-background">
            <div className="flex items-center gap-3 bg-primary px-4 py-5 text-primary-foreground sm:px-6">
              <School className="size-9 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs">HortaNet · Portal da Escola</p>
                <p className="mt-1 text-lg font-bold">Escola Municipal Jardim das Flores</p>
              </div>
            </div>
            <div className="space-y-5 p-3 sm:p-6">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { icon: Truck, label: "Entregas", value: "8", tone: "text-primary" },
                  { icon: Package, label: "Total entregue", value: "R$ 4.800,00", tone: "text-primary" },
                  { icon: Clock, label: "Faturas em aberto", value: "R$ 1.800,00", tone: "text-highlight" },
                  { icon: CheckCircle2, label: "Faturas pagas", value: "R$ 3.000,00", tone: "text-primary" },
                ].map(({ icon: Icon, label, value, tone }) => (
                  <div key={label} className="min-w-0 rounded-lg border border-border bg-card p-3">
                    <Icon className={`mb-2 size-5 ${tone}`} />
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className={`mt-1 break-words text-base font-bold ${tone}`}>{value}</p>
                  </div>
                ))}
              </div>
              <Tabs defaultValue="entregas">
                <TabsList className="grid h-11 w-full grid-cols-3">
                  <TabsTrigger value="entregas">Entregas</TabsTrigger>
                  <TabsTrigger value="faturas">Faturas</TabsTrigger>
                  <TabsTrigger value="contrato">Contrato</TabsTrigger>
                </TabsList>
                <TabsContent value="entregas" className="mt-4 space-y-3">
                  <p className="text-sm font-semibold text-heading">Novembro de 2026</p>
                  {[
                    ["Pedido #00042", "24/11/2026 · 5 produtos", "R$ 650,00"],
                    ["Pedido #00041", "17/11/2026 · 4 produtos", "R$ 550,00"],
                  ].map(([title, detail, value]) => (
                    <div key={title} className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                      <div><p className="font-semibold text-heading">{title}</p><p className="mt-1 text-xs text-muted-foreground">{detail}</p></div>
                      <p className="font-bold text-primary">{value}</p>
                    </div>
                  ))}
                </TabsContent>
                <TabsContent value="faturas" className="mt-4 space-y-3">
                  {[
                    { title: "Fatura #000018", value: "R$ 1.800,00", status: "Em aberto", tone: "text-highlight" },
                    { title: "Fatura #000017", value: "R$ 3.000,00", status: "Paga", tone: "text-primary" },
                  ].map(({ title, value, status, tone }) => (
                    <div key={title} className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                      <div><p className="font-semibold text-heading">{title}</p><p className={`mt-1 text-xs font-semibold ${tone}`}>{status}</p></div>
                      <p className="font-bold text-heading">{value}</p>
                    </div>
                  ))}
                </TabsContent>
                <TabsContent value="contrato" className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead><tr className="border-b border-border text-muted-foreground"><th className="py-2 pr-3 font-medium">Produto</th><th className="px-2 py-2 text-right font-medium">Contratado</th><th className="px-2 py-2 text-right font-medium">Entregue</th><th className="py-2 pl-2 text-right font-medium">Saldo</th></tr></thead>
                    <tbody>
                      {[["Banana", "500 KG", "200 KG", "300 KG"], ["Tomate", "300 KG", "120 KG", "180 KG"]].map(([product, contracted, delivered, balance]) => (
                        <tr key={product} className="border-b border-border"><td className="py-3 pr-3 font-semibold">{product}</td><td className="whitespace-nowrap px-2 py-3 text-right">{contracted}</td><td className="whitespace-nowrap px-2 py-3 text-right">{delivered}</td><td className="whitespace-nowrap py-3 pl-2 text-right font-bold text-primary">{balance}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </TabsContent>
              </Tabs>
            </div>
          </div>
          <figcaption className="mt-3 text-center text-xs text-muted-foreground">Prévia ilustrativa do Portal da Escola com dados demonstrativos.</figcaption>
        </figure>
        <p className="mx-auto mt-7 max-w-2xl text-center text-sm leading-relaxed text-muted-foreground">O acesso escolar é criado pelo fornecedor. Com seu e-mail e senha, a escola utiliza o mesmo botão <strong className="text-heading">Entrar no sistema</strong> e é direcionada ao seu portal, onde vê somente os dados da própria escola.</p>
      </div>
    </section>
  );
}
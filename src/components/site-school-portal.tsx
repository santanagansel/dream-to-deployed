import { CheckCircle2, Clock, FileText, Package, School, Truck } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const highlights = [
  { icon: Truck, title: "Entregas e comprovantes", text: "Consulte as entregas por mês, confira os produtos recebidos e visualize ou imprima cada comprovante." },
  { icon: FileText, title: "Faturas e notas fiscais", text: "Acompanhe as faturas em aberto e pagas, com os comprovantes vinculados e o número da nota fiscal." },
  { icon: Package, title: "Contrato e saldo", text: "Veja as quantidades contratadas, o que já foi entregue e o saldo restante de cada produto." },
];

const metrics = [
  { icon: Truck, label: "Entregas", value: "8", tone: "text-primary" },
  { icon: Package, label: "Total entregue", value: "R$ 4.800,00", tone: "text-primary" },
  { icon: Clock, label: "Em aberto", value: "R$ 1.800,00", tone: "text-highlight" },
  { icon: CheckCircle2, label: "Pagas", value: "R$ 3.000,00", tone: "text-primary" },
];

export function SiteSchoolPortal() {
  return (
    <section className="border-y border-border/70 bg-background">
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
        <h2 className="text-3xl font-bold tracking-tight text-heading sm:text-4xl">Portal da Escola</h2>
        <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">
          Mais transparência para o cliente: um espaço exclusivo para a escola acompanhar entregas, faturas e saldo do contrato no celular ou no computador.
        </p>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {highlights.map(({ icon: Icon, title, text }) => (
            <article key={title} className="rounded-2xl border border-border bg-card p-6 shadow-xs">
              <span className="inline-flex size-10 items-center justify-center rounded-xl bg-secondary text-primary">
                <Icon className="size-5" />
              </span>
              <h3 className="mt-4 text-base font-bold text-heading">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
            </article>
          ))}
        </div>
        <figure className="mx-auto mt-10 max-w-4xl">
          <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
            <div className="flex items-center gap-3 bg-primary px-5 py-5 text-primary-foreground sm:px-6">
              <School className="size-8 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs text-primary-foreground/85">HortaNet · Portal da Escola</p>
                <p className="mt-0.5 text-lg font-bold">Escola Municipal Jardim das Flores</p>
              </div>
            </div>
            <div className="space-y-5 p-4 sm:p-6">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {metrics.map(({ icon: Icon, label, value, tone }) => (
                  <div key={label} className="min-w-0 rounded-2xl border border-border bg-background p-3.5">
                    <Icon className={`mb-2 size-4 ${tone}`} />
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className={`mt-1 break-words text-base font-bold ${tone}`}>{value}</p>
                  </div>
                ))}
              </div>
              <Tabs defaultValue="entregas">
                <TabsList className="grid h-11 w-full grid-cols-3 rounded-full">
                  <TabsTrigger value="entregas" className="rounded-full">Entregas</TabsTrigger>
                  <TabsTrigger value="faturas" className="rounded-full">Faturas</TabsTrigger>
                  <TabsTrigger value="contrato" className="rounded-full">Contrato</TabsTrigger>
                </TabsList>
                <TabsContent value="entregas" className="mt-4 space-y-3">
                  <p className="text-sm font-semibold text-heading">Novembro de 2026</p>
                  {[
                    ["Pedido #00042", "24/11/2026 · 5 produtos", "R$ 650,00"],
                    ["Pedido #00041", "17/11/2026 · 4 produtos", "R$ 550,00"],
                  ].map(([title, detail, value]) => (
                    <div key={title} className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3 last:border-b-0 last:pb-0">
                      <div>
                        <p className="font-semibold text-heading">{title}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{detail}</p>
                      </div>
                      <p className="font-bold text-primary">{value}</p>
                    </div>
                  ))}
                </TabsContent>
                <TabsContent value="faturas" className="mt-4 space-y-3">
                  {[
                    { title: "Fatura #000018", value: "R$ 1.800,00", status: "Em aberto", tone: "text-highlight" },
                    { title: "Fatura #000017", value: "R$ 3.000,00", status: "Paga · NF 001245", tone: "text-primary" },
                  ].map(({ title, value, status, tone }) => (
                    <div key={title} className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3 last:border-b-0 last:pb-0">
                      <div>
                        <p className="font-semibold text-heading">{title}</p>
                        <p className={`mt-0.5 text-xs font-semibold ${tone}`}>{status}</p>
                      </div>
                      <p className="font-bold text-heading">{value}</p>
                    </div>
                  ))}
                </TabsContent>
                <TabsContent value="contrato" className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground">
                        <th className="py-2 pr-3 font-medium">Produto</th>
                        <th className="px-2 py-2 text-right font-medium">Contratado</th>
                        <th className="px-2 py-2 text-right font-medium">Entregue</th>
                        <th className="py-2 pl-2 text-right font-medium">Saldo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[["Banana", "500 KG", "200 KG", "300 KG"], ["Tomate", "300 KG", "120 KG", "180 KG"]].map(([product, contracted, delivered, balance]) => (
                        <tr key={product} className="border-b border-border last:border-b-0">
                          <td className="py-3 pr-3 font-semibold">{product}</td>
                          <td className="whitespace-nowrap px-2 py-3 text-right">{contracted}</td>
                          <td className="whitespace-nowrap px-2 py-3 text-right">{delivered}</td>
                          <td className="whitespace-nowrap py-3 pl-2 text-right font-bold text-primary">{balance}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TabsContent>
              </Tabs>
            </div>
          </div>
          <figcaption className="mt-3 text-center text-xs text-muted-foreground">Prévia ilustrativa do Portal da Escola com dados fictícios.</figcaption>
        </figure>
        <p className="mx-auto mt-6 max-w-2xl text-center text-sm leading-relaxed text-muted-foreground">
          O acesso é criado pelo fornecedor. Com e-mail e senha, a escola entra pelo mesmo botão <strong className="text-heading">Entrar</strong> e visualiza apenas os próprios dados.
        </p>
      </div>
    </section>
  );
}
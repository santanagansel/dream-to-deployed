import type { ReactNode } from "react";
import { Check, CheckCircle2, Clock, CreditCard, FileText, History, Leaf, Menu, Plus, Printer, Receipt, Truck } from "lucide-react";
import { BrandMark } from "@/components/brand";

function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <figure className="relative mx-auto w-full max-w-[330px]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-2 top-1/2 -z-10 aspect-square -translate-y-1/2 rounded-full bg-secondary" />
      <Leaf aria-hidden="true" className="pointer-events-none absolute -left-7 top-14 hidden size-6 -rotate-12 text-primary/35 sm:block" />
      <Leaf aria-hidden="true" className="pointer-events-none absolute -right-7 bottom-20 hidden size-5 rotate-45 text-primary/35 sm:block" />
      <div className="rounded-[2.25rem] border border-border bg-card p-3 shadow-xl shadow-primary/10">
        <div className="mx-auto mb-2.5 h-1.5 w-16 rounded-full bg-border" />
        <div className="rounded-[1.6rem] bg-background p-3.5 text-left">
          <div className="flex items-center justify-between rounded-xl bg-card px-3 py-2 shadow-xs">
            <div className="flex items-center gap-2">
              <Menu className="size-4 text-muted-foreground" />
              <BrandMark className="size-5" />
              <span className="text-xs font-bold text-heading">HortaNet</span>
            </div>
            <span className="flex size-6 items-center justify-center rounded-full bg-secondary text-primary">
              <Leaf className="size-3.5" />
            </span>
          </div>
          {children}
        </div>
      </div>
      <figcaption className="mt-3 text-center text-xs text-muted-foreground">Tela do sistema com dados de exemplo</figcaption>
    </figure>
  );
}

export function DashboardPhone() {
  return (
    <PhoneFrame>
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <div className="rounded-xl border border-border border-b-2 border-b-highlight bg-card p-3 text-center">
          <Clock className="mx-auto size-4 text-highlight" />
          <p className="mt-1.5 text-sm font-bold text-foreground">R$ 1.250,00</p>
          <p className="mt-0.5 text-[10px] font-semibold tracking-wide text-muted-foreground">A RECEBER</p>
        </div>
        <div className="rounded-xl border border-border border-b-2 border-b-primary bg-card p-3 text-center">
          <Check className="mx-auto size-4 text-primary" />
          <p className="mt-1.5 text-sm font-bold text-foreground">R$ 4.800,00</p>
          <p className="mt-0.5 text-[10px] font-semibold tracking-wide text-muted-foreground">RECEBIDO (MÊS)</p>
        </div>
      </div>
      <div className="mt-2.5 flex items-center justify-between rounded-xl border border-border bg-card px-3 py-2.5">
        <div className="flex items-center gap-2">
          <Truck className="size-4 text-primary" />
          <div>
            <p className="text-xs font-semibold text-heading">Entregas de hoje</p>
            <p className="text-[10px] text-muted-foreground">2 entregas registradas</p>
          </div>
        </div>
        <span className="text-xs font-bold text-heading">R$ 320,00</span>
      </div>
      <div className="mt-2.5 flex items-center justify-center gap-1.5 rounded-full bg-highlight py-2.5 text-xs font-bold text-highlight-foreground shadow-sm">
        <Plus className="size-3.5" />NOVA ENTREGA
      </div>
      <div className="mt-2 flex items-center justify-center gap-1.5 rounded-full border border-border bg-card py-2 text-xs font-semibold text-heading">
        <Receipt className="size-3.5 text-primary" />Lançar Despesa
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[10px] font-medium text-muted-foreground">
        {[{ icon: FileText, label: "Faturas" }, { icon: CreditCard, label: "Caixa" }, { icon: History, label: "Histórico" }].map(({ icon: Icon, label }) => (
          <div key={label} className="flex flex-col items-center gap-1 py-1">
            <Icon className="size-4 text-primary" />
            <span>{label}</span>
          </div>
        ))}
      </div>
      <div className="mt-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-heading">Últimas entregas</span>
          <span className="text-[10px] font-semibold text-primary">Ver todas →</span>
        </div>
        <div className="mt-2 space-y-2">
          {[["Escola Municipal Exemplo", "Hoje · R$ 180,00"], ["Escola Estadual Exemplo", "Ontem · R$ 140,00"]].map(([school, info]) => (
            <div key={school} className="flex items-center justify-between rounded-xl border border-border bg-card px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-heading">{school}</p>
                <p className="text-[10px] text-muted-foreground">{info}</p>
              </div>
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                <Printer className="size-3.5" />
              </span>
            </div>
          ))}
        </div>
      </div>
    </PhoneFrame>
  );
}

export function InvoicesPhone() {
  return (
    <PhoneFrame>
      <p className="mt-3 text-sm font-bold text-heading">Financeiro</p>
      <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl border border-border bg-card p-1.5 text-center text-[10px] font-medium text-muted-foreground">
        {["Gerar", "Faturas", "Recebidos", "Caixa", "Despesas", "Contas"].map((tab) => (
          <span key={tab} className={tab === "Faturas" ? "rounded-full bg-primary py-1 font-semibold text-primary-foreground" : "py-1"}>
            {tab}
          </span>
        ))}
      </div>
      <div className="mt-2.5 rounded-xl border border-border bg-card p-2.5">
        <p className="text-[10px] font-semibold text-heading">Filtrar por status</p>
        <div className="mt-1.5 rounded-full bg-background px-3 py-1.5 text-[11px] text-foreground">Todas as faturas</div>
      </div>
      <div className="mt-2.5 space-y-2.5">
        <div className="rounded-xl border border-border bg-card p-3">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-bold text-heading">Escola Municipal Exemplo</p>
            <span className="shrink-0 text-xs font-bold text-heading">R$ 850,00</span>
          </div>
          <p className="mt-1 text-[10px] text-muted-foreground">Fatura do mês · NF vinculada</p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold text-primary">PAGA</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-background px-2.5 py-1 text-[10px] font-semibold text-heading">
              <Printer className="size-3" />Imprimir
            </span>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-3">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-bold text-heading">Escola Estadual Exemplo</p>
            <span className="shrink-0 text-xs font-bold text-heading">R$ 640,00</span>
          </div>
          <p className="mt-1 text-[10px] text-muted-foreground">Fatura do mês · aguardando pagamento</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-highlight/15 px-2 py-0.5 text-[10px] font-bold text-highlight">PENDENTE</span>
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-background px-2.5 py-1 text-[10px] font-semibold text-heading">
                <Printer className="size-3" />Imprimir
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[10px] font-semibold text-primary-foreground">
                <CheckCircle2 className="size-3" />Receber
              </span>
            </div>
          </div>
        </div>
      </div>
    </PhoneFrame>
  );
}
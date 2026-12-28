import { useState } from "react";
import { Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

const screens = [
  { title: "Nova Entrega", detail: "Produtos e quantidades por escola, direto no celular", image: "/site-entrega.png", alt: "Tela de Nova Entrega com limão, banana e total de R$ 290,00", width: 780, height: 1912 },
  { title: "Comprovante de entrega", detail: "Impressão térmica de 80 mm para assinatura na hora", image: "/site-comprovante.png", alt: "Comprovante de entrega com produtos, total e assinatura", width: 600, height: 1068 },
  { title: "Fatura profissional", detail: "Documento A4 pronto para imprimir ou enviar em PDF", image: "/site-fatura.png", alt: "Fatura A4 com emitente, escola, tabela e assinatura", width: 1588, height: 1530 },
];

export function SiteGallery() {
  const [selected, setSelected] = useState<(typeof screens)[number] | null>(null);

  return (
    <section className="border-y border-border/70 bg-background">
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
        <h2 className="text-3xl font-bold tracking-tight text-heading sm:text-4xl">O HortaNet por dentro</h2>
        <p className="mt-3 max-w-xl text-muted-foreground">Veja as telas reais do aplicativo, da entrega ao comprovante e à fatura em PDF.</p>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {screens.map((screen) => (
            <figure key={screen.title} className="min-w-0 rounded-2xl border border-border bg-card p-4 shadow-xs">
              <div className="relative flex h-[340px] items-center justify-center overflow-hidden rounded-xl bg-background p-3 sm:h-[380px]">
                <img src={screen.image} alt={screen.alt} width={screen.width} height={screen.height} loading="lazy" className="h-full w-full object-contain" />
                <Button variant="outline" size="icon" className="absolute right-3 bottom-3 rounded-full bg-card shadow-xs" aria-label={`Ampliar ${screen.title}`} title={`Ampliar ${screen.title}`} onClick={() => setSelected(screen)}>
                  <Maximize2 />
                </Button>
              </div>
              <figcaption className="mt-4 px-1">
                <h3 className="text-base font-bold text-heading">{screen.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{screen.detail}</p>
              </figcaption>
            </figure>
          ))}
        </div>
        <p className="mt-5 text-xs text-muted-foreground">Telas reais do sistema com dados ilustrativos.</p>
      </div>
      <Dialog open={selected !== null} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <DialogContent className="max-h-[94svh] w-[calc(100%-24px)] max-w-4xl overflow-y-auto">
          <DialogTitle>{selected?.title}</DialogTitle>
          <DialogDescription>Imagem demonstrativa do HortaNet sem dados reais.</DialogDescription>
          {selected && <img src={selected.image} alt={selected.alt} width={selected.width} height={selected.height} className="mx-auto h-auto max-h-[75svh] w-full object-contain" />}
        </DialogContent>
      </Dialog>
    </section>
  );
}
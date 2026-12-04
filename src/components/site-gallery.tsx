import { useState } from "react";
import { Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import entrega from "@/assets/site-entrega.png.asset.json";
import comprovante from "@/assets/site-comprovante.png.asset.json";
import fatura from "@/assets/site-fatura.png.asset.json";

const screens = [
  { title: "Nova Entrega", detail: "Produtos e quantidades por escola", image: entrega, alt: "Tela de Nova Entrega com limão, banana e total de R$ 290,00", width: 780, height: 1883 },
  { title: "Comprovante de entrega", detail: "Impressão térmica de 80 mm", image: comprovante, alt: "Comprovante de entrega com produtos, total e assinatura", width: 600, height: 1068 },
  { title: "Fatura profissional", detail: "Documento A4 para enviar em PDF", image: fatura, alt: "Fatura A4 com emitente, escola, tabela e assinatura", width: 1596, height: 1536 },
];

export function SiteGallery() {
  const [selected, setSelected] = useState<(typeof screens)[number] | null>(null);
  return <section className="border-y border-border bg-card">
    <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
      <p className="text-sm font-semibold uppercase text-highlight">O HortaNet por dentro</p>
      <h2 className="mt-3 text-3xl font-bold text-heading sm:text-4xl">Da entrega à fatura.</h2>
      <div className="mt-10 grid gap-8 md:grid-cols-3">
        {screens.map(screen => <figure key={screen.title} className="min-w-0">
          <div className="relative flex h-[360px] items-center justify-center overflow-hidden rounded-lg border border-border bg-muted p-4 sm:h-[400px]">
            <img src={screen.image.url} alt={screen.alt} width={screen.width} height={screen.height} loading="lazy" className="h-full w-full object-contain" />
            <Button variant="outline" size="icon" className="absolute right-3 bottom-3 bg-card" aria-label={`Ampliar ${screen.title}`} title={`Ampliar ${screen.title}`} onClick={() => setSelected(screen)}><Maximize2 /></Button>
          </div>
          <figcaption className="mt-4"><h3 className="text-lg font-semibold text-heading">{screen.title}</h3><p className="mt-1 text-sm text-muted-foreground">{screen.detail}</p></figcaption>
        </figure>)}
      </div>
      <p className="mt-6 text-xs text-muted-foreground">Telas do sistema com dados demonstrativos.</p>
    </div>
    <Dialog open={selected !== null} onOpenChange={open => { if (!open) setSelected(null); }}>
      <DialogContent className="max-h-[94svh] w-[calc(100%-24px)] max-w-4xl overflow-y-auto">
        <DialogTitle>{selected?.title}</DialogTitle>
        <DialogDescription>Dados demonstrativos do HortaNet.</DialogDescription>
        {selected && <img src={selected.image.url} alt={selected.alt} width={selected.width} height={selected.height} className="mx-auto h-auto max-h-[75svh] w-full object-contain" />}
      </DialogContent>
    </Dialog>
  </section>;
}
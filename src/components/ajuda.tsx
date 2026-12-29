import { useMemo, useState } from "react";
import { Search, MessageCircle, Mail, BookOpen, PlayCircle, Download, FileDown } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { buildManualPdf } from "@/lib/manual-pdf";
import { deliverFile } from "@/lib/invoice-pdf";
import { Input } from "@/components/ui/input";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { MANUAL, MANUAL_VERSION } from "@/data/manual";
import { Aulas } from "@/components/aulas";
import { AppDownloads } from "@/components/app-downloads";
import { InstalarApp } from "@/components/instalar-app";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const tab = "h-12 min-w-0 gap-1.5 rounded-lg px-1 text-sm font-semibold sm:gap-2 sm:text-base text-foreground data-[state=active]:bg-highlight data-[state=active]:text-highlight-foreground data-[state=active]:shadow";
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function Ajuda() {
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const baixarManual = async () => {
    setBusy(true);
    try { await deliverFile(await buildManualPdf(), "Manual-HortaNet.pdf"); } catch { toast.error("Não foi possível gerar o manual em PDF."); }
    setBusy(false);
  };
  const secoes = useMemo(() => {
    const t = norm(q.trim());
    if (!t) return MANUAL;
    return MANUAL.map((s) => ({ ...s, topicos: s.topicos.filter((tp) => norm(tp.titulo + " " + tp.passos.join(" ") + " " + (tp.dica ?? "")).includes(t)) }))
      .filter((s) => s.topicos.length > 0);
  }, [q]);

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4">
      <div>
        <h1 className="text-2xl font-bold text-primary">Ajuda & Manual</h1>
        <p className="text-sm text-muted-foreground">Guia ilustrado do HortaNet, passo a passo. Atualizado: {MANUAL_VERSION}.</p>
      </div>
      <InstalarApp />
      <Tabs defaultValue="manual">
        <TabsList className="grid h-auto w-full grid-cols-3 gap-1 rounded-xl border bg-card p-1">
          <TabsTrigger value="manual" className={tab}><BookOpen className="size-4 shrink-0" /> Manual</TabsTrigger>
          <TabsTrigger value="aulas" className={tab}><PlayCircle className="size-4 shrink-0" /> Vídeos</TabsTrigger>
          <TabsTrigger value="downloads" className={tab}><Download className="size-4 shrink-0" /> Downloads</TabsTrigger>
        </TabsList>
        <TabsContent value="manual" className="space-y-5 pt-3">
      <Button variant="highlight" className="h-12 w-full rounded-xl text-base font-bold" disabled={busy} onClick={() => void baixarManual()}>
        <FileDown /> {busy ? "Gerando manual…" : "Baixar manual em PDF"}
      </Button>
      <p className="text-sm text-muted-foreground">Para produtores, equipe e escolas. Todas as imagens usam dados fictícios; a área Administração não faz parte deste manual.</p>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input aria-label="Buscar no manual" className="h-12 pl-10" placeholder="Buscar: fatura, impressora, contrato…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {secoes.length === 0 && <p className="text-center text-muted-foreground">Nenhum tópico encontrado.</p>}
      {secoes.map((s) => (
        <section key={s.secao} className="rounded-2xl border bg-card p-4">
          <h2 className="mb-1 text-lg font-bold">{s.secao}</h2>
          <Accordion type="multiple" defaultValue={q ? s.topicos.map((t) => t.titulo) : []}>
            {s.topicos.map((t) => (
              <AccordionItem key={t.titulo} value={t.titulo}>
                <AccordionTrigger className="text-left text-base">{t.titulo}</AccordionTrigger>
                <AccordionContent>
                  <ol className="list-decimal space-y-1.5 pl-5 text-[15px]">
                    {t.passos.map((p) => <li key={p}>{p}</li>)}
                  </ol>
                  {t.dica && <p className="mt-3 rounded-lg bg-secondary p-3 text-sm"><b>Dica:</b> {t.dica}</p>}
                  <figure className="mt-4 rounded-xl border bg-background p-3">
                    <a href={`/manual/${t.tela}.jpg`} target="_blank" rel="noopener noreferrer" aria-label={`Ampliar imagem: ${t.titulo}`}>
                      <img src={`/manual/${t.tela}.jpg`} alt={`${t.titulo} — exemplo demonstrativo do HortaNet`} loading="lazy" width={430} height={1000} className="mx-auto h-auto max-h-[640px] w-full max-w-sm object-contain" />
                    </a>
                    <figcaption className="mt-2 text-center text-xs text-muted-foreground">{t.tela === "impressora-80mm" ? "Montagem ilustrativa da impressora de 80 mm — não é um teste físico." : "Tela do aplicativo com dados fictícios."} Toque na imagem para ampliar.</figcaption>
                  </figure>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      ))}
        </TabsContent>
        <TabsContent value="aulas"><Aulas /></TabsContent>
        <TabsContent value="downloads"><AppDownloads /></TabsContent>
      </Tabs>
      <a href="https://wa.me/5565993301170" target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 rounded-xl bg-primary p-4 font-semibold text-primary-foreground">
        <MessageCircle className="size-5" /> Falar com o suporte HortaNet
      </a>
      <a href="mailto:suporte@hortanet.com.br" className="flex items-center justify-center gap-2 rounded-xl border bg-card p-3.5 text-sm font-medium text-foreground hover:bg-secondary">
        <Mail className="size-4 text-primary" /> suporte@hortanet.com.br
      </a>
    </div>
  );
}

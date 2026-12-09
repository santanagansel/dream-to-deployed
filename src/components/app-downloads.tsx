import { Download, Printer, RefreshCw, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useAppDownloads } from "@/hooks/use-app-downloads";
import type { AppLink } from "@/lib/app-downloads";

function DownloadItem({ app }: { app: AppLink }) {
  return <article className="rounded-lg border bg-card p-4">
    <div className="flex items-start gap-3">
      <Printer className="mt-1 size-6 shrink-0 text-primary" />
      <div className="min-w-0 flex-1 space-y-2">
        <h2 className="break-words text-lg font-semibold">{app.title}</h2>
        <p className="text-sm text-muted-foreground">Android{app.version ? ` · Versão ${app.version}` : ""}</p>
        <p className="text-xs text-muted-foreground">Publicado em {new Date(app.created_at).toLocaleDateString("pt-BR")}</p>
        {app.description && <p className="whitespace-pre-wrap break-words text-sm">{app.description}</p>}
        <Button asChild><a href={app.url} target="_blank" rel="noopener noreferrer"><Download />Baixar aplicativo</a></Button>
      </div>
    </div>
  </article>;
}

export function AppDownloads() {
  const { data, isPending, error, refetch } = useAppDownloads();
  const available = data?.filter((app) => app.active) ?? [];
  return <div className="space-y-4 pt-3">
    <h2 className="flex items-center gap-2 text-xl font-bold text-primary"><Smartphone className="size-5" />Aplicativos para Android</h2>
    {isPending && <p className="text-muted-foreground">Carregando aplicativos…</p>}
    {error && <div role="alert"><p className="text-destructive">Não foi possível carregar os aplicativos.</p><Button variant="outline" onClick={() => void refetch()}><RefreshCw />Tentar novamente</Button></div>}
    {!isPending && !error && available.length === 0 && <p className="text-muted-foreground">Nenhum aplicativo disponível no momento.</p>}
    {available.map((app) => <DownloadItem key={app.id} app={app} />)}
    <Accordion type="single" collapsible>
      <AccordionItem value="install"><AccordionTrigger>Como instalar no Android</AccordionTrigger><AccordionContent>
        <ol className="list-decimal space-y-2 pl-5 text-sm">
          <li>Toque em “Baixar aplicativo”, baixe o arquivo na página que abrir e abra-o na pasta Downloads do celular.</li>
          <li>Se o Android solicitar, permita a instalação por esse navegador ou gerenciador de arquivos em “Instalar apps desconhecidos”.</li>
          <li>Volte ao arquivo, toque em “Instalar” e depois em “Abrir”.</li>
          <li>Depois da instalação, desative novamente a permissão de instalar apps desconhecidos.</li>
        </ol>
        <p className="mt-3 text-sm text-muted-foreground">APK funciona somente no Android, não no iPhone. Instale apenas aplicativos de origem confiável e não desative o Play Protect. Os nomes das opções podem variar por aparelho.</p>
      </AccordionContent></AccordionItem>
    </Accordion>
  </div>;
}

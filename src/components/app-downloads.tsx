import { useEffect, useState } from "react";
import { Download, Printer, RefreshCw, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useAppDownloads } from "@/hooks/use-app-downloads";
import { supabase } from "@/integrations/supabase/client";
import { apkSize, type AppDownload } from "@/lib/app-downloads";

function DownloadItem({ app }: { app: AppDownload }) {
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let alive = true;
    async function prepare() {
      setUrl(""); setFailed(false);
      const { data, error } = await supabase.storage.from("downloads").createSignedUrl(app.file_path, 600, { download: app.file_name });
      if (alive) { setUrl(data?.signedUrl ?? ""); setFailed(!!error); }
    }
    void prepare();
    const timer = setInterval(() => void prepare(), 540_000);
    return () => { alive = false; clearInterval(timer); };
  }, [app.file_path, app.file_name, retry]);
  return <article className="rounded-lg border bg-card p-4">
    <div className="flex items-start gap-3">
      <Printer className="mt-1 size-6 shrink-0 text-primary" />
      <div className="min-w-0 flex-1 space-y-2">
        <h2 className="break-words text-lg font-semibold">{app.title}</h2>
        <p className="text-sm text-muted-foreground">Android · {app.version ? `Versão ${app.version} · ` : ""}{apkSize(app.file_size)}</p>
        <p className="text-xs text-muted-foreground">Publicado em {new Date(app.created_at).toLocaleDateString("pt-BR")}</p>
        {app.description && <p className="whitespace-pre-wrap break-words text-sm">{app.description}</p>}
        {url ? <Button asChild><a href={url}><Download />Baixar aplicativo (.APK)</a></Button>
          : <Button disabled={!failed} variant="outline" onClick={() => setRetry((n) => n + 1)}>{failed ? <><RefreshCw />Tentar novamente</> : "Preparando download…"}</Button>}
        {failed && <p role="alert" className="text-sm text-destructive">Não foi possível preparar o download.</p>}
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
          <li>Baixe o APK e abra o arquivo na pasta Downloads do celular.</li>
          <li>Se o Android solicitar, permita a instalação por esse navegador ou gerenciador de arquivos em “Instalar apps desconhecidos”.</li>
          <li>Volte ao arquivo, toque em “Instalar” e depois em “Abrir”.</li>
          <li>Depois da instalação, desative novamente a permissão de instalar apps desconhecidos.</li>
        </ol>
        <p className="mt-3 text-sm text-muted-foreground">APK funciona somente no Android, não no iPhone. Instale apenas aplicativos de origem confiável e não desative o Play Protect. Os nomes das opções podem variar por aparelho.</p>
      </AccordionContent></AccordionItem>
    </Accordion>
  </div>;
}

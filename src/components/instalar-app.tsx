import { useEffect, useState } from "react";
import { CheckCircle2, Download, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { currentInstallMode, promptInstall, subscribeInstall, type InstallMode } from "@/lib/install";

const STEPS: Record<Exclude<InstallMode, "installed" | "prompt">, { intro: string; steps: string[] }> = {
  inapp: {
    intro: "Você abriu o HortaNet por dentro de outro aplicativo (como o WhatsApp), que não permite instalar.",
    steps: ["Toque nos 3 pontinhos no canto superior da tela.", "Escolha “Abrir no Chrome” (ou “Abrir no navegador”).", "Volte em Ajuda & Manual e toque em “Instalar HortaNet agora”."],
  },
  ios: {
    intro: "No iPhone a instalação é feita pelo Safari:",
    steps: ["Abra este endereço no Safari.", "Toque no botão Compartilhar (quadrado com a seta para cima).", "Escolha “Adicionar à Tela de Início” e confirme em “Adicionar”."],
  },
  android: {
    intro: "Se o botão de instalar não apareceu, faça pelo menu do Chrome:",
    steps: ["Toque nos 3 pontinhos no canto superior direito.", "Escolha “Instalar aplicativo” ou “Adicionar à tela inicial”.", "Confirme em “Instalar”. O ícone do HortaNet aparece na tela do celular."],
  },
  desktop: {
    intro: "No computador, use o Chrome ou o Edge:",
    steps: ["Clique no ícone de instalar no final da barra de endereço (um monitor com uma seta).", "Ou abra o menu de 3 pontinhos e escolha “Instalar HortaNet”.", "Confirme em “Instalar”."],
  },
};

export function InstalarApp() {
  // Unknown until the browser is read: the server cannot tell the device.
  const [mode, setMode] = useState<InstallMode | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const read = () => setMode(currentInstallMode());
    read();
    return subscribeInstall(read);
  }, []);
  if (mode === null) return null;
  if (mode === "installed") return (
    <p className="flex items-center gap-2 rounded-xl bg-secondary p-3 text-sm">
      <CheckCircle2 className="size-5 shrink-0 text-primary" /> Aplicativo HortaNet já instalado neste aparelho.
    </p>
  );
  async function install() {
    setBusy(true);
    try { if (await promptInstall()) toast.success("HortaNet instalado! Procure o ícone na tela do aparelho."); }
    catch { toast.error("Não foi possível abrir a instalação. Siga os passos pelo menu do navegador."); }
    finally { setBusy(false); }
  }
  const help = mode === "prompt" ? null : STEPS[mode];
  return (
    <section aria-label="Instalar aplicativo" className="rounded-2xl border bg-card p-4">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Smartphone className="size-6" /></span>
        <div className="min-w-0">
          <h2 className="text-lg font-bold">Instalar aplicativo</h2>
          <p className="text-sm text-muted-foreground">Tenha o HortaNet na tela do celular, abrindo direto como um aplicativo.</p>
        </div>
      </div>
      {mode === "prompt" && (
        <Button className="mt-4 h-12 w-full text-base font-bold" disabled={busy} onClick={() => void install()}>
          <Download /> Instalar HortaNet agora
        </Button>
      )}
      {help && (
        <div className="mt-4">
          <p className="text-sm font-semibold">{help.intro}</p>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[15px]">{help.steps.map((s) => <li key={s}>{s}</li>)}</ol>
        </div>
      )}
    </section>
  );
}

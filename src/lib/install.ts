// Install-to-home-screen support: keeps Chrome's install prompt for a button and
// decides which instructions to show where no prompt exists. No service worker here (see pwa.ts).
export type InstallMode = "installed" | "prompt" | "inapp" | "ios" | "android" | "desktop";

export function installMode(e: { ua: string; standalone: boolean; hasPrompt: boolean }): InstallMode {
  if (e.standalone) return "installed";
  // Browsers embedded in WhatsApp, Instagram or Facebook cannot install apps.
  if (/FBAN|FBAV|Instagram|WhatsApp|; wv\)/i.test(e.ua)) return "inapp";
  if (e.hasPrompt) return "prompt";
  if (/iPad|iPhone|iPod/i.test(e.ua)) return "ios";
  if (/Android/i.test(e.ua)) return "android";
  return "desktop";
}

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

let deferred: PromptEvent | null = null;
let installed = false;
let started = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

/** Call once in the browser, as early as possible: the prompt event fires only once per page. */
export function startInstallCapture() {
  if (started || typeof window === "undefined") return;
  started = true;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as PromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    installed = true;
    notify();
  });
}

export function subscribeInstall(l: () => void) {
  listeners.add(l);
  return () => { listeners.delete(l); };
}

export function currentInstallMode(): InstallMode {
  const nav = navigator as Navigator & { standalone?: boolean };
  const standalone = installed || window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
  return installMode({ ua: navigator.userAgent, standalone, hasPrompt: deferred !== null });
}

/** Opens the browser's own install dialog. Returns whether the user accepted. */
export async function promptInstall(): Promise<boolean> {
  const e = deferred;
  if (!e) return false;
  await e.prompt();
  const { outcome } = await e.userChoice;
  deferred = null;
  notify();
  return outcome === "accepted";
}
